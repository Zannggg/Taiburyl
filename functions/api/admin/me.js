// GET /api/admin/me — страница /admin проверяет доступ. Не админ → 404.
import { json, route } from '../../_lib/http.js';
import { requireAdmin, paywallOn } from '../../_lib/subs.js';

export const onRequest = route({
  async GET(ctx) {
    const user = await requireAdmin(ctx);
    return json({ admin: { email: user.email }, paywall: paywallOn(ctx.env), subs_ready: await ctx.db.subsReady() });
  },
});
