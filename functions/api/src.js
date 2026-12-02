// POST /api/src { src, ev: 'open' | 'solve' } — анонимный учёт рекламы (страница с задачей /?src=…, screen.js).
// Хранится только «сутки по Алматы + метка → два счётчика». Ни IP, ни cookie, ни id устройства; сессия не читается.
// Повторы с одного устройства страница отсекает сама (sessionStorage), сервер просто прибавляет 1.
import { json, route, readJson, ApiError } from '../_lib/http.js';
import { almatyDate, almatyDay } from '../_lib/subs.js';
import { normSrc, SRC_EVENTS, SRC_DAY_CAP } from '../_lib/src.js';

export const onRequest = route({
  async POST(ctx) {
    const body = await readJson(ctx.request);
    const src = normSrc(body.src);
    if (!src) throw new ApiError(400, 'BAD_REQUEST', { field: 'src' });
    const field = Object.hasOwn(SRC_EVENTS, body.ev) ? SRC_EVENTS[body.ev] : null;
    if (!field) throw new ApiError(400, 'BAD_REQUEST', { field: 'ev' });
    const counted = await ctx.db.srcHit(almatyDate(almatyDay(ctx.now)), src, field, SRC_DAY_CAP);
    return json({ ok: true, counted });
  },
});
