// /api/admin/subscriptions — только ADMIN_USER_IDS.
// GET  → действующие подписки и истекающие в ближайшие 7 дней, сколько мест «цены основателя» занято.
// POST { account_id, plan, ends_at: 'YYYY-MM-DD', amount_kzt, note } → activateSubscription() (единая точка включения тарифа).
import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { DAY, activateSubscription, endOfDayAlmaty, planCfg, requireAdmin } from '../../../_lib/subs.js';

const pub = (s) => ({ id: s.id, account_id: s.account_id, email: s.email, plan: s.plan, status: s.status, starts_at: s.starts_at, ends_at: s.ends_at,
  amount_kzt: s.amount_kzt, note: s.note, created_by: s.created_by, created_at: s.created_at });

export const onRequest = route({
  async GET(ctx) {
    await requireAdmin(ctx);
    if (!(await ctx.db.subsReady())) throw new ApiError(503, 'NOT_AVAILABLE');
    const active = await ctx.db.listSubscriptions(ctx.now, ctx.now);
    const p = planCfg('personal');
    return json({
      active: active.map(pub),
      expiring: active.filter((s) => s.ends_at <= ctx.now + 7 * DAY).map(pub),
      founder: { used: await ctx.db.founderUsed(p.founder_price_kzt), limit: p.founder_limit, price_kzt: p.founder_price_kzt },
    });
  },
  async POST(ctx) {
    const admin = await requireAdmin(ctx);
    const b = await readJson(ctx.request);
    if (typeof b.account_id !== 'string') throw new ApiError(400, 'BAD_REQUEST', { field: 'account_id' });
    const amount = typeof b.amount_kzt === 'string' ? Number(b.amount_kzt.replace(/\s/g, '')) : b.amount_kzt;
    const sub = await activateSubscription(ctx, {
      accountId: b.account_id, plan: b.plan, endsAt: endOfDayAlmaty(b.ends_at), amountKzt: amount,
      note: b.note, createdBy: admin.email,
    });
    return json({ subscription: pub(sub) }, 201);
  },
});
