// POST /api/hype/rush/finish { run_id, device, results: [1,0,1,…] } → { score, solved, errors, best, record, rank? }
// results — верно/неверно по выданной последовательности с начала. Очки с комбо считает сервер.
import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { checkRun, deviceHash, weekStart } from '../../../_lib/hype.js';
import { hypeOn } from '../../../_lib/hypewho.js';

export const onRequest = route({
  async POST(ctx) {
    await hypeOn(ctx);
    const body = await readJson(ctx.request);
    const dev = await deviceHash(ctx, body.device);
    const run = typeof body.run_id === 'string' ? await ctx.db.getRun(body.run_id.slice(0, 64)) : null;
    if (!run || run.device_hash !== dev) throw new ApiError(404, 'NOT_FOUND');
    if (run.finished_at) throw new ApiError(409, 'RUN_FINISHED');
    const r = checkRun(run, body.results, ctx.now);
    if (!(await ctx.db.finishRun(run.id, r, ctx.now))) throw new ApiError(409, 'RUN_FINISHED');
    let best = null, record = false;
    if (run.child_id) {
      const before = await ctx.db.getStats(run.child_id);
      const prev = before ? (run.mode === 3 ? before.rush3_best : before.rush5_best) : 0;
      if (!run.event_id) await ctx.db.bumpRushBest(run.child_id, run.mode, r.score, ctx.now);
      best = Math.max(prev, r.score); record = r.score > prev && r.score > 0;
    }
    let rank = null;
    if (run.event_id) {
      const board = await ctx.db.eventBoard(run.event_id, 1000, false);
      const i = board.findIndex((x) => x.player_id === run.player_id);
      rank = i >= 0 ? i + 1 : null;
      const mine = board[i];
      best = mine ? mine.score : r.score; record = mine ? r.score >= mine.score && r.score > 0 : false;
    } else if (run.child_id) {
      const board = await ctx.db.weekBoard(weekStart(ctx.now), run.mode, 1000);
      const i = board.findIndex((x) => x.child_id === run.child_id);
      rank = i >= 0 ? i + 1 : null;
    }
    return json({ ...r, best, record, rank });
  },
});
