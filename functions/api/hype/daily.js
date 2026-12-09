// Задача дня — одна для всех (выбор по дате, Алматы).
// GET /api/hype/daily → { day, id, n, solved_pct }
// POST /api/hype/daily { device, solved: bool, ms, child_id? } → { n, solved_pct, faster_pct } — один ответ на устройство (или игрока) в день.
import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { limit } from '../../_lib/auth.js';
import { dailyId, dayStr, deviceHash } from '../../_lib/hype.js';
import { hypeOn, who } from '../../_lib/hypewho.js';

const pct = (a, b) => (b ? Math.round((a * 100) / b) : 0);

export const onRequest = route({
  async GET(ctx) {
    const day = dayStr(ctx.now), id = dailyId(day);
    if (!(await ctx.db.hypeReady())) return json({ day, id, n: 0, solved_pct: null });
    const s = await ctx.db.dailyStats(day, 0);
    return json({ day, id, n: s.n, solved_pct: s.n ? pct(s.solved, s.n) : null });
  },
  async POST(ctx) {
    await hypeOn(ctx);
    const body = await readJson(ctx.request);
    const dev = await deviceHash(ctx, body.device);
    await limit(ctx, 'daily', dev, 20, 3600);
    if (typeof body.solved !== 'boolean' || !Number.isInteger(body.ms) || body.ms < 0 || body.ms > 3600000) throw new ApiError(400, 'BAD_REQUEST', { field: 'ms' });
    const me = await who(ctx, body.child_id);
    const day = dayStr(ctx.now), solver = me ? 'p:' + me.child_id : 'd:' + dev;
    await ctx.db.putDaily(day, solver, body.solved ? 1 : 0, body.ms, ctx.now);
    const mine = await ctx.db.getDaily(day, solver);   // первый ответ дня остаётся
    const s = await ctx.db.dailyStats(day, mine.ms);
    return json({ day, n: s.n, solved_pct: pct(s.solved, s.n), faster_pct: mine.solved ? pct(s.slower, Math.max(1, s.solved - 1)) : null, solved: !!mine.solved });
  },
});
