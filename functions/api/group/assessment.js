import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { tokenRow } from './me.js';
import { parseAssessment } from '../../_lib/learn.js';

// Отчёт теста «Талдау» ребёнка группы «играющих» (для кабинета тренера).
// { child_id, rating: 100–3000, solved: 0–15, total: 1–15, themes: { <тема>: 0 | 1 } } — темы только из PUZZLE_THEMES, не больше 15.
export const onRequest = route({
  async POST(ctx) {
    const row = await tokenRow(ctx);
    const body = await readJson(ctx.request);
    const child = typeof body.child_id === 'string' ? await ctx.db.getChild(body.child_id) : null;
    if (!child || child.group_id !== row.group_id) throw new ApiError(404, 'NOT_FOUND');
    const rep = parseAssessment(body);
    await ctx.db.addAssessment(child.id, rep, ctx.now);
    await ctx.db.markChildSeen(child.id, ctx.now);
    await ctx.db.touchSpace(row.group_id, ctx.now);
    return json({ ok: true });
  },
});
