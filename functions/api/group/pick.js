import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { tokenRow } from './me.js';

export const onRequest = route({
  // «Кім ойнайды?»: ребёнок выбрал себя. Запоминаем последний вход и где он занимается.
  async POST(ctx) {
    const row = await tokenRow(ctx);
    const body = await readJson(ctx.request);
    const child = typeof body.child_id === 'string' ? await ctx.db.getChild(body.child_id) : null;
    if (!child || child.group_id !== row.group_id) throw new ApiError(404, 'NOT_FOUND');
    const group = await ctx.db.getGroup(row.group_id);
    await ctx.db.markChildSeen(child.id, row.place, ctx.now);
    if (group && group.teacher_id === null) await ctx.db.touchSpace(group.id, ctx.now);
    return json({ ok: true });
  },
});
