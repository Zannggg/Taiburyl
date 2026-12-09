// GET /api/hype/me[?child_id=] — рейтинг, серия, цель дня, рекорды Жылдам, точки графика (90 дней), ник и «скрыть меня» (взрослый).
// PUT /api/hype/me { child_id?, stats?: {...}, nick?, lb_hidden? } — устройство присылает своё состояние (оно считается на устройстве;
// в публичные таблицы рейтинг не идёт, поэтому сервер только проверяет границы). Ник и скрытие — только у взрослого.
import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { genNick, nickKey, parseNick, dayStr } from '../../_lib/hype.js';
import { hypeOn, who } from '../../_lib/hypewho.js';

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const int = (v, lo, hi, f) => { if (!Number.isInteger(v) || v < lo || v > hi) throw new ApiError(400, 'BAD_REQUEST', { field: f }); return v; };
const dayOrNull = (v, f) => { if (v === null || v === undefined) return null; if (typeof v !== 'string' || !DAY_RE.test(v)) throw new ApiError(400, 'BAD_REQUEST', { field: f }); return v; };

export function parseStats(s) {
  if (!s || typeof s !== 'object') throw new ApiError(400, 'BAD_REQUEST', { field: 'stats' });
  const vol = Number(s.vol);
  if (!(vol > 0 && vol < 1)) throw new ApiError(400, 'BAD_REQUEST', { field: 'vol' });
  return {
    rating: int(s.rating, 100, 3000, 'rating'), rd: int(s.rd, 30, 350, 'rd'), vol, rated_n: int(s.rated_n, 0, 1e6, 'rated_n'),
    streak: int(s.streak, 0, 10000, 'streak'), streak_best: int(s.streak_best, 0, 10000, 'streak_best'),
    last_day: dayOrNull(s.last_day, 'last_day'), freeze_week: dayOrNull(s.freeze_week, 'freeze_week'),
    goal: int(s.goal, 1, 100, 'goal'), day: dayOrNull(s.day, 'day'), day_count: int(s.day_count, 0, 10000, 'day_count'),
    rush3_best: int(s.rush3_best | 0, 0, 1000, 'rush3_best'), rush5_best: int(s.rush5_best | 0, 0, 1000, 'rush5_best'),
  };
}

async function out(ctx, me) {
  const st = await ctx.db.getStats(me.child_id);
  const pts = await ctx.db.ratingPoints(me.child_id, dayStr(ctx.now - 90 * 86400));
  return json({ kind: me.kind, stats: st ? { ...st, child_id: undefined } : null, points: pts,
    ...(me.kind === 'adult' ? { nick: me.user.nick || null, lb_hidden: me.user.lb_hidden | 0, suggest: me.user.nick ? null : genNick() } : {}) });
}

export const onRequest = route({
  async GET(ctx) {
    await hypeOn(ctx);
    const me = await who(ctx, ctx.url.searchParams.get('child_id'));
    if (!me) throw new ApiError(401, 'UNAUTHORIZED');
    return out(ctx, me);
  },
  async PUT(ctx) {
    await hypeOn(ctx);
    const body = await readJson(ctx.request);
    const me = await who(ctx, body.child_id);
    if (!me) throw new ApiError(401, 'UNAUTHORIZED');
    if (body.stats !== undefined) {
      const s = parseStats(body.stats);
      await ctx.db.putStats(me.child_id, s, ctx.now);
      if (s.rated_n > 0) await ctx.db.putRatingPoint(me.child_id, dayStr(ctx.now), s.rating);
    }
    if (body.nick !== undefined || body.lb_hidden !== undefined) {
      if (me.kind !== 'adult') throw new ApiError(403, 'ADULT_ONLY');
      if (body.nick !== undefined) {
        const n = parseNick(body.nick), k = nickKey(n);
        if (await ctx.db.nickTaken(k, me.user.id)) throw new ApiError(409, 'NICK_TAKEN', { field: 'nick' });
        await ctx.db.setUserNick(me.user.id, n, k);
        me.user.nick = n;
      }
      if (body.lb_hidden !== undefined) {
        if (body.lb_hidden !== true && body.lb_hidden !== false) throw new ApiError(400, 'BAD_REQUEST', { field: 'lb_hidden' });
        if ((me.user.lb_hidden | 0) !== 2) { await ctx.db.setLbHidden(me.user.id, body.lb_hidden ? 1 : 0); me.user.lb_hidden = body.lb_hidden ? 1 : 0; }
      }
    }
    return out(ctx, me);
  },
});
