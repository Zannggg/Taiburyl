// DELETE /api/admin/subscriptions/:id — отменить ошибочно включённый тариф (запись остаётся со status = 'cancelled').
import { ApiError, json, route } from '../../../_lib/http.js';
import { requireAdmin } from '../../../_lib/subs.js';

export const onRequest = route({
  async DELETE(ctx) {
    await requireAdmin(ctx);
    if (!(await ctx.db.subsReady())) throw new ApiError(503, 'NOT_AVAILABLE');
    const s = await ctx.db.getSubscription(String(ctx.params.id || ''));
    if (!s) throw new ApiError(404, 'NOT_FOUND');
    await ctx.db.cancelSubscription(s.id);
    return json({ ok: true });
  },
});
