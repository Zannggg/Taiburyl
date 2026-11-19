// GET /api/admin/accounts?email=<начало email> — поиск аккаунта для «Тарифті қосу». Только ADMIN_USER_IDS.
// Возвращает email, тип аккаунта, дату регистрации и подписки аккаунта.
import { ApiError, json, route } from '../../_lib/http.js';
import { requireAdmin } from '../../_lib/subs.js';

export const onRequest = route({
  async GET(ctx) {
    await requireAdmin(ctx);
    const q = String(ctx.url.searchParams.get('email') || '').trim().toLowerCase();
    if (q.length < 3 || q.length > 254) throw new ApiError(400, 'BAD_REQUEST', { field: 'email' });
    const rows = await ctx.db.searchUsersByEmail(q);
    const subs = await ctx.db.subsReady();
    const out = [];
    for (const u of rows) {
      const full = await ctx.db.getUserById(u.id);
      out.push({ id: u.id, email: u.email, role: full.self_learner ? 'self' : u.role, created_at: u.created_at,
        subscriptions: subs ? (await ctx.db.subsOfUser(u.id)).map(pub) : [] });
    }
    return json({ accounts: out });
  },
});
const pub = (s) => ({ id: s.id, plan: s.plan, status: s.status, starts_at: s.starts_at, ends_at: s.ends_at, amount_kzt: s.amount_kzt, note: s.note, created_by: s.created_by, created_at: s.created_at });
