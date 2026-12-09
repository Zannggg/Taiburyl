// GET /api/hype/board?scope=week|group&mode=3|5[&child_id=…] — таблицы лидеров Жылдам за текущую неделю (с понедельника, Алматы).
// week — только взрослые аккаунты («свой профиль»), по нику, без скрытых; дети туда не попадают никогда.
// group — группа или семья: видят только её участники (Bearer-токен устройства с child_id своего ребёнка) или её учитель (сессия + ?space_id=).
import { ApiError, json, route } from '../../_lib/http.js';
import { requireUser } from '../../_lib/auth.js';
import { weekStart } from '../../_lib/hype.js';
import { hypeOn, isAdmin, who } from '../../_lib/hypewho.js';

export const onRequest = route({
  async GET(ctx) {
    await hypeOn(ctx);
    const scope = ctx.url.searchParams.get('scope') === 'group' ? 'group' : 'week';
    const mode = ctx.url.searchParams.get('mode') === '5' ? 5 : 3;
    const from = weekStart(ctx.now);
    if (scope === 'week') {
      const me = await who(ctx, ctx.url.searchParams.get('child_id'));
      const admin = await isAdmin(ctx);
      const rows = await ctx.db.weekBoard(from, mode, 50);
      return json({ scope, mode, week_start: from, rows: rows.map((r, i) => ({ rank: i + 1, nick: r.nick, score: r.score,
        me: !!(me && me.child_id === r.child_id), ...(admin ? { id: r.child_id } : {}) })),
        me: me && me.kind === 'adult' ? { nick: me.nick, hidden: me.hidden } : null });
    }
    // группа: ребёнок с устройства группы или учитель / родитель — владелец группы
    let groupId = null, meId = null;
    if (ctx.request.headers.get('authorization')) {
      const me = await who(ctx, ctx.url.searchParams.get('child_id'));
      groupId = me.group_id; meId = me.child_id;
    } else {
      const user = await requireUser(ctx);
      const g = await ctx.db.getGroup(String(ctx.url.searchParams.get('space_id') || '').slice(0, 64));
      if (!g || g.teacher_id !== user.id) throw new ApiError(404, 'NOT_FOUND');
      groupId = g.id;
    }
    const rows = await ctx.db.groupBoard(groupId, from, mode);
    return json({ scope, mode, week_start: from, rows: rows.map((r, i) => ({ rank: i + 1, nick: r.nick, avatar: r.avatar, score: r.score, me: r.child_id === meId })) });
  },
});
