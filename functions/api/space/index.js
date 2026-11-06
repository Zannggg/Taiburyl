import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { limit } from '../../_lib/auth.js';
import * as v from '../../_lib/validate.js';
import { NEW_SPACES_PER_DAY, MAX_SPACE_CHILDREN, SPACE_TYPES, createSpace, publicSpace, publicSpaceChild, requireSpace } from '../../_lib/space.js';

export const onRequest = route({
  // Создать группу или семью: только название. Ключ возвращается один раз (в базе остаётся хеш).
  async POST(ctx) {
    const body = await readJson(ctx.request);
    const type = v.oneOf(body.type, SPACE_TYPES, 'BAD_REQUEST', 'type');
    const name = v.groupName(body.name);
    try {
      await limit(ctx, 'space-new', ctx.ip, NEW_SPACES_PER_DAY, 86400);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'RATE_LIMITED') throw new ApiError(429, 'CREATE_LIMIT', e.extra);
      throw e;
    }
    await ctx.db.purgeExpired(ctx.now);
    await ctx.db.purgeInactiveSpaces(ctx.now);
    const made = await createSpace(ctx, type, name);
    const space = await ctx.db.getGroup(made.id);
    return json({ space: publicSpace(space), key: made.key }, 201);
  },

  // Кабинет: группа/семья, дети с краткой сводкой, аулы, пройденные в режиме класса.
  async GET(ctx) {
    const space = await requireSpace(ctx);
    const children = (await ctx.db.listSpaceChildren(space.id)).map(publicSpaceChild);
    const class_auls = (await ctx.db.listClassAuls(space.id)).map((r) => r.aul_id);
    return json({ space: publicSpace(space), children, class_auls, max_children: MAX_SPACE_CHILDREN[space.type] });
  },

  async PUT(ctx) {
    const space = await requireSpace(ctx);
    const body = await readJson(ctx.request);
    const name = v.groupName(body.name);
    await ctx.db.updateGroupName(space.id, name);
    return json({ space: publicSpace({ ...space, name }) });
  },

  async DELETE(ctx) {
    const space = await requireSpace(ctx);
    await ctx.db.deleteSpace(space.id);
    return json({ ok: true });
  },
});
