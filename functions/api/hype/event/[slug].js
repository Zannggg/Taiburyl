// Челлендж /c/<slug>.
// GET  /api/hype/event/<slug> (заголовок X-Device — участник этого устройства) → { event, state, board (топ-10), counts, me }
// POST /api/hype/event/<slug> { device, nick, adult: true } — вступить: ник (свой или предложенный) и галочка «18 жастамын»; аккаунт не нужен.
// Админ (сессия из ADMIN_USER_IDS) видит в board id строк — для кнопки «Жасыру / Скрыть» в режиме экрана.
import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { currentUser, limit } from '../../../_lib/auth.js';
import { newId } from '../../../_lib/crypto.js';
import { DEVICE_RE, deviceHash, genNick, nickKey, parseNick } from '../../../_lib/hype.js';
import { hypeOn, isAdmin } from '../../../_lib/hypewho.js';

const stateOf = (e, now) => (now < e.starts_at ? 'soon' : now >= e.ends_at ? 'over' : 'live');
export const publicEvent = (e, now) => ({ slug: e.slug, title: e.title, starts_at: e.starts_at, ends_at: e.ends_at, mode: e.mode, state: stateOf(e, now) });

async function load(ctx) {
  await hypeOn(ctx);
  const slug = String(ctx.params.slug || '').toLowerCase().slice(0, 32);
  const ev = await ctx.db.getEventBySlug(slug);
  if (!ev) throw new ApiError(404, 'NOT_FOUND');
  return ev;
}

export const onRequest = route({
  async GET(ctx) {
    const ev = await load(ctx);
    const admin = await isAdmin(ctx);
    const n = Math.min(50, Math.max(1, parseInt(ctx.url.searchParams.get('n') || '10', 10) || 10));
    const board = await ctx.db.eventBoard(ev.id, n, false);
    let me = null;
    const d = ctx.request.headers.get('x-device');
    if (d && DEVICE_RE.test(d)) {
      const p = await ctx.db.eventPlayerByDevice(ev.id, await deviceHash(ctx, d));
      if (p) {
        const all = await ctx.db.eventBoard(ev.id, 1000, false);
        const i = all.findIndex((x) => x.player_id === p.id);
        me = { nick: p.nick, best: i >= 0 ? all[i].score : 0, rank: i >= 0 ? i + 1 : null, hidden: !!p.hidden };
      }
    }
    return json({ event: publicEvent(ev, ctx.now), board: board.map((r, i) => ({ rank: i + 1, nick: r.nick, score: r.score, ...(admin ? { id: r.player_id } : {}) })),
      counts: await ctx.db.eventCounts(ev.id), me, admin, suggest: me ? null : genNick() });
  },
  async POST(ctx) {
    const ev = await load(ctx);
    const body = await readJson(ctx.request);
    if (body.adult !== true) throw new ApiError(400, 'ADULT_REQUIRED', { field: 'adult' });
    const dev = await deviceHash(ctx, body.device);
    await limit(ctx, 'event-join', ctx.ip, 60, 3600);
    if (stateOf(ev, ctx.now) === 'over') throw new ApiError(409, 'EVENT_CLOSED');
    const nick = parseNick(body.nick), key = nickKey(nick);
    const had = await ctx.db.eventPlayerByDevice(ev.id, dev);
    if (had) return json({ ok: true, nick: had.nick });
    if (await ctx.db.eventNickTaken(ev.id, key)) throw new ApiError(409, 'NICK_TAKEN', { field: 'nick' });
    const user = await currentUser(ctx);
    let childId = null;
    if (user && (await ctx.db.selfReady())) childId = await ctx.db.getSelfChildId(user.id);
    await ctx.db.createEventPlayer({ id: newId(), event_id: ev.id, nick, nick_key: key, device_hash: dev, child_id: childId, created_at: ctx.now });
    return json({ ok: true, nick });
  },
});
