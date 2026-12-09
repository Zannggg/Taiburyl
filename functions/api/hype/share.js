// POST /api/hype/share { how: 'button' | 'share' | 'download' | 'copy' } — учёт «Бөлісу» (только счётчик по дням, без id):
// button — нажали кнопку (share_click), остальное — чем закончилось (share_share / share_download / share_copy).
import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { dayStr } from '../../_lib/hype.js';

const HOW = ['button', 'share', 'download', 'copy'];
export const onRequest = route({
  async POST(ctx) {
    const body = await readJson(ctx.request);
    if (!HOW.includes(body.how)) throw new ApiError(400, 'BAD_REQUEST', { field: 'how' });
    if (!(await ctx.db.hypeReady())) return json({ ok: true, counted: false });
    const day = dayStr(ctx.now);
    await ctx.db.metricHit(day, body.how === 'button' ? 'share_click' : 'share_' + body.how);
    return json({ ok: true, counted: true });
  },
});
