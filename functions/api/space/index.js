import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { limit } from '../../_lib/auth.js';
import * as v from '../../_lib/validate.js';
import { NEW_SPACES_PER_DAY, MAX_SPACE_CHILDREN, SPACE_TYPES, TRACKS, createSpace, publicHomework, publicSpace, publicSpaceChild, requireSpace } from '../../_lib/space.js';

export const onRequest = route({
  // Создать группу или семью: только название. Ключ возвращается один раз (в базе остаётся хеш).
  async POST(ctx) {
    const body = await readJson(ctx.request);
    const type = v.oneOf(body.type, SPACE_TYPES, 'BAD_REQUEST', 'type');
    const name = v.groupName(body.name);
    // трек выбирает только группа; у семьи всегда «сказки»
    const track = type === 'group' && body.track !== undefined ? v.oneOf(body.track, TRACKS, 'BAD_REQUEST', 'track') : 'tales';
    try {
      await limit(ctx, 'space-new', ctx.ip, NEW_SPACES_PER_DAY, 86400);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'RATE_LIMITED') throw new ApiError(429, 'CREATE_LIMIT', e.extra);
      throw e;
    }
    await ctx.db.purgeExpired(ctx.now);
    await ctx.db.purgeInactiveSpaces(ctx.now);
    const made = await createSpace(ctx, type, name, track);
    const space = await ctx.db.getGroup(made.id);
    return json({ space: publicSpace(space), key: made.key }, 201);
  },

  // Кабинет: группа/семья, дети с краткой сводкой, аулы, пройденные в режиме класса.
  async GET(ctx) {
    const space = await requireSpace(ctx);
    const children = (await ctx.db.listSpaceChildren(space.id)).map(publicSpaceChild);
    const class_auls = (await ctx.db.listClassAuls(space.id)).map((r) => r.aul_id);
    const out = { space: publicSpace(space), children, class_auls, max_children: MAX_SPACE_CHILDREN[space.type] };
    if (space.type === 'group' && space.track === 'puzzles') {
      // домашние задания с итогом по каждому ребёнку; точность по темам для всей группы
      out.homework = [];
      for (const h of await ctx.db.listHomework(space.id)) {
        const stats = await ctx.db.homeworkStats(space.id, h.puzzle_ids);
        out.homework.push({ ...publicHomework(h), stats: stats.map((r) => ({ child_id: r.child_id, solved: r.solved | 0, errors: r.errors | 0, hints: r.hints | 0, touched: r.touched | 0 })) });
      }
      out.themes = (await ctx.db.themeStats(space.id)).map((r) => ({ theme: r.theme, n: r.n | 0, clean: r.clean | 0 }));
      // тест «Талдау»: до 20 отчётов на ребёнка (новые первыми) и точность каждого ребёнка по темам
      out.assessments = (await ctx.db.listAssessments(space.id)).map((r) => {
        let themes = {}; try { themes = JSON.parse(r.themes); } catch { /* пусто */ }
        return { child_id: r.child_id, rating: r.rating, solved: r.solved, total: r.total, themes, created_at: r.created_at };
      });
      out.child_themes = (await ctx.db.childThemeStats(space.id)).map((r) => ({ child_id: r.child_id, theme: r.theme, n: r.n | 0, clean: r.clean | 0 }));
    }
    return json(out);
  },

  async PUT(ctx) {
    const space = await requireSpace(ctx);
    const body = await readJson(ctx.request);
    // { name?, track? } — трек меняется только у группы
    const name = body.name === undefined ? space.name : v.groupName(body.name);
    let track = space.track || 'tales';
    if (body.track !== undefined) {
      if (space.type !== 'group') throw new ApiError(403, 'GROUP_ONLY');
      track = v.oneOf(body.track, TRACKS, 'BAD_REQUEST', 'track');
      if (track !== space.track) await ctx.db.setGroupTrack(space.id, track);
    }
    if (name !== space.name) await ctx.db.updateGroupName(space.id, name);
    return json({ space: publicSpace({ ...space, name, track }) });
  },

  async DELETE(ctx) {
    const space = await requireSpace(ctx);
    await ctx.db.deleteSpace(space.id);
    return json({ ok: true });
  },
});
