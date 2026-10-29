import { json, route } from '../../_lib/http.js';
import { requireUser } from '../../_lib/auth.js';

export const onRequest = route({
  // Для AUL_LOCK на фронте: full_access = есть хотя бы один действующий план.
  async GET(ctx) {
    const user = await requireUser(ctx);
    const active = await ctx.db.listActivePlans(user.id, ctx.now);
    return json({ full_access: active.length > 0, active }); // expires_at: null — бессрочно
  },
});
