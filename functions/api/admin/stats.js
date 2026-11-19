// GET /api/admin/stats — цифры для /admin/stats (только ADMIN_USER_IDS). Время — Алматы (UTC+5).
// Регистрации: сегодня / 7 / 30 дней по типам (self, parent, teacher) и по дням за 30 дней.
// Активные (решили ≥1 задачу): дети групп и аккаунты с «своим профилем»; гости сайта считаются только в Cloudflare Web Analytics.
import { json, route } from '../../_lib/http.js';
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
    return json({
      generated_at: ctx.now, timezone: 'Asia/Almaty (UTC+5)',
      registrations: { ...regs, by_day: Object.entries(byDay).map(([date, v]) => ({ date, ...v })) },
      active_users: raw.active, puzzles_solved: raw.solved, tests_taken: raw.tests,
      teacher_groups: raw.groups, homework: raw.homework, subscriptions: raw.subs,
    });
  },
});
