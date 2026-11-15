import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { tokenRow } from './me.js';
import { PUZZLE_THEMES } from '../../_lib/space.js';

// Отчёт теста «Талдау» ребёнка группы «играющих» (для кабинета тренера).
// { child_id, rating: 100–3000, solved: 0–15, total: 1–15, themes: { <тема>: 0 | 1 } } — темы только из PUZZLE_THEMES, не больше 15.
export const onRequest = route({
  async POST(ctx) {
    const row = await tokenRow(ctx);
    const body = await readJson(ctx.request);
    const child = typeof body.child_id === 'string' ? await ctx.db.getChild(body.child_id) : null;
    if (!child || child.group_id !== row.group_id) throw new ApiError(404, 'NOT_FOUND');
    const int = (x, lo, hi, f) => { if (!Number.isInteger(x) || x < lo || x > hi) throw new ApiError(400, 'BAD_REQUEST', { field: f }); return x; };
    const rating = int(body.rating, 100, 3000, 'rating'), total = int(body.total, 1, 15, 'total'), solved = int(body.solved, 0, total, 'solved');
    const th = body.themes;
    if (!th || typeof th !== 'object' || Array.isArray(th)) throw new ApiError(400, 'BAD_REQUEST', { field: 'themes' });
    const keys = Object.keys(th);
    if (!keys.length || keys.length > 15 || keys.some((k) => !PUZZLE_THEMES.includes(k) || (th[k] !== 0 && th[k] !== 1))) throw new ApiError(400, 'BAD_REQUEST', { field: 'themes' });
    const themes = JSON.stringify(Object.fromEntries(keys.map((k) => [k, th[k]])));
    await ctx.db.addAssessment(child.id, { rating, solved, total, themes }, ctx.now);
    await ctx.db.markChildSeen(child.id, ctx.now);
    await ctx.db.touchSpace(row.group_id, ctx.now);
    return json({ ok: true });
  },
});
