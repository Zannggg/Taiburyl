// GET /api/admin/stats — цифры для /admin/stats (только ADMIN_USER_IDS). Время — Алматы (UTC+5).
// Регистрации: сегодня / 7 / 30 дней по типам (self, parent, teacher) и по дням за 30 дней.
// Источники рекламы (?src=…): «открыли» и «решили» по меткам — по дням за 30 дней и суммы за сегодня / 7 / 30 дней (таблица src_stats).
// «Жылдам» (миграция 0010): игр сегодня / 7 / 30 дней, средний счёт, возвраты D1/D7 (по устройствам, когорта — день первой игры), «Бөлісу»:
// нажатия кнопки и открытия ссылки ?src=share. Без миграции 0010 — hype: null.
// Активные (решили ≥1 задачу): дети групп и аккаунты с «своим профилем»; гости сайта считаются только в Cloudflare Web Analytics.
import { json, route } from '../../_lib/http.js';
import { retention } from '../../_lib/hype.js';
import { DAY, almatyDate, almatyDay, almatyDayStart, almatyMonthStart, requireAdmin } from '../../_lib/subs.js';

export const onRequest = route({
  async GET(ctx) {
    await requireAdmin(ctx);
    const today = almatyDayStart(ctx.now);
    const t = { now: ctx.now, today, d7: today - 6 * DAY, d30: today - 29 * DAY, month: almatyMonthStart(ctx.now) };
    const raw = await ctx.db.statsRaw(t);
    const kinds = ['self', 'parent', 'teacher'];
    const zero = () => ({ self: 0, parent: 0, teacher: 0, total: 0 });
    const regs = { today: zero(), d7: zero(), d30: zero() };
    const byDay = {};
    for (let i = 0; i < 30; i++) byDay[almatyDate(almatyDay(t.d30) + i)] = zero();
    for (const r of raw.regs) {
      const k = kinds.includes(r.kind) ? r.kind : 'parent';
      for (const [key, from] of [['today', t.today], ['d7', t.d7], ['d30', t.d30]]) if (r.created_at >= from) { regs[key][k]++; regs[key].total++; }
      const d = byDay[almatyDate(almatyDay(r.created_at))];
      if (d) { d[k]++; d.total++; }
    }
    const dToday = almatyDate(almatyDay(t.today)), d7 = almatyDate(almatyDay(t.d7)), d30 = almatyDate(almatyDay(t.d30));
    const srcRows = await ctx.db.srcRows(d30);
    const per = {};
    for (const r of srcRows) {
      const p = per[r.src] || (per[r.src] = { src: r.src, today: { opens: 0, solves: 0 }, d7: { opens: 0, solves: 0 }, d30: { opens: 0, solves: 0 } });
      for (const [key, from] of [['today', dToday], ['d7', d7], ['d30', d30]]) if (r.day >= from) { p[key].opens += r.opens; p[key].solves += r.solves; }
    }
    const sources = {
      totals: Object.values(per).sort((a, b) => b.d30.opens - a.d30.opens || a.src.localeCompare(b.src)),
      by_day: srcRows.map((r) => ({ date: r.day, src: r.src, opens: r.opens, solves: r.solves })),
    };
    const hype = await hypeStats(ctx, t, per);
    return json({
      generated_at: ctx.now, timezone: 'Asia/Almaty (UTC+5)',
      registrations: { ...regs, by_day: Object.entries(byDay).map(([date, v]) => ({ date, ...v })) },
      active_users: raw.active, puzzles_solved: raw.solved, tests_taken: raw.tests,
      teacher_groups: raw.groups, homework: raw.homework, subscriptions: raw.subs, sources, hype,
    });
  },
});

async function hypeStats(ctx, t, srcPer) {
  if (!(await ctx.db.hypeReady())) return null;
  const d30s = almatyDate(almatyDay(t.d30));
  const raw = await ctx.db.hypeStatsRaw(t.d30, d30s);
  const fin = raw.runs.filter((r) => r.finished_at);
  const span = (from) => { const xs = fin.filter((r) => r.started_at >= from); return { games: xs.length, avg: xs.length ? Math.round((xs.reduce((a, r) => a + r.score, 0) / xs.length) * 10) / 10 : null,
    players: new Set(xs.map((r) => r.device_hash)).size, events: xs.filter((r) => r.event_id).length }; };
  const metric = (key, from) => raw.metrics.filter((m) => m.key === key && m.day >= from).reduce((a, m) => a + m.n, 0);
  const dT = almatyDate(almatyDay(t.today)), d7 = almatyDate(almatyDay(t.d7));
  const sh = srcPer.share || { today: { opens: 0 }, d7: { opens: 0 }, d30: { opens: 0 } };
  return {
    today: span(t.today), d7: span(t.d7), d30: span(t.d30),
    retention: retention(raw.runs, raw.firsts, almatyDay(t.now)),
    shares: { clicks: { today: metric('share_click', dT), d7: metric('share_click', d7), d30: metric('share_click', d30s) },
      opens: { today: sh.today.opens, d7: sh.d7.opens, d30: sh.d30.opens } },
  };
}
