// POST /api/hype/rush/start { mode: 3|5, device, event?: slug, child_id? } → { run_id, ids, sec, started_at, best }
// Сервер выдаёт последовательность задач (по seed) — по ней же проверяется итог. Гость тоже играет (id устройства, только солёный хеш).
import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { limit } from '../../../_lib/auth.js';
import { newId } from '../../../_lib/crypto.js';
import { MODES, deviceHash, rushSequence } from '../../../_lib/hype.js';
import { hypeOn, who } from '../../../_lib/hypewho.js';

export const onRequest = route({
  async POST(ctx) {
    await hypeOn(ctx);
    const body = await readJson(ctx.request);
    const mode = body.mode === 5 ? 5 : body.mode === 3 ? 3 : null;
    if (!mode) throw new ApiError(400, 'BAD_REQUEST', { field: 'mode' });
    const dev = await deviceHash(ctx, body.device);
    await limit(ctx, 'rush-start', dev, 60, 3600);
    await limit(ctx, 'rush-start-ip', ctx.ip, 300, 3600);
    let ev = null, player = null;
    if (body.event !== undefined) {
      ev = typeof body.event === 'string' ? await ctx.db.getEventBySlug(body.event.toLowerCase().slice(0, 32)) : null;
      if (!ev) throw new ApiError(404, 'NOT_FOUND');
      if (ctx.now < ev.starts_at || ctx.now >= ev.ends_at) throw new ApiError(409, 'EVENT_CLOSED');
      player = await ctx.db.eventPlayerByDevice(ev.id, dev);
      if (!player) throw new ApiError(409, 'EVENT_JOIN_FIRST');
      if (ev.mode !== mode) throw new ApiError(400, 'BAD_REQUEST', { field: 'mode' });
    }
    const me = await who(ctx, body.child_id);
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    const id = newId();
    await ctx.db.createRun({ id, child_id: me && me.child_id, player_id: player && player.id, event_id: ev && ev.id, device_hash: dev, mode, seed, started_at: ctx.now });
    const st = me ? await ctx.db.getStats(me.child_id) : null;
    return json({ run_id: id, ids: rushSequence(seed, MODES[mode].len), sec: MODES[mode].sec, started_at: ctx.now,
      best: st ? (mode === 3 ? st.rush3_best : st.rush5_best) : null });
  },
});
