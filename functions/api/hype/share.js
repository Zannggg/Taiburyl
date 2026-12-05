// POST /api/hype/share { how: 'share' | 'download' | 'copy' } — учёт нажатий «Бөлісу» (только счётчик по дням, без id).
import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { dayStr } from '../../_lib/hype.js';

const HOW = ['share', 'download', 'copy'];
export const onRequest = route({
  async POST(ctx) {
    const body = await readJson(ctx.request);
    if (!HOW.includes(body.how)) throw new ApiError(400, 'BAD_REQUEST', { field: 'how' });
    if (!(await ctx.db.hypeReady())) return json({ ok: true, counted: false });
    const day = dayStr(ctx.now);
    await ctx.db.metricHit(day, 'share_click');
    await ctx.db.metricHit(day, 'share_' + body.how);
    return json({ ok: true, counted: true });
  },
});
