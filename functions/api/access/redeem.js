import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { limit, requireUser } from '../../_lib/auth.js';
import { normalizeCode } from '../../_lib/codes.js';
import { PLAN_SECONDS } from '../../_lib/validate.js';

export const onRequest = route({
  async POST(ctx) {
    const user = await requireUser(ctx);
    const body = await readJson(ctx.request);
    await limit(ctx, 'redeem', user.id, 10, 3600); // все попытки, не только неудачные

    const code = normalizeCode(body.code);
    const row = code.length === 12 ? await ctx.db.getAccessCode(code) : null;
    if (!row) throw new ApiError(404, 'CODE_INVALID', { field: 'code' });
    if (row.redeemed_at) throw new ApiError(409, 'CODE_USED', { field: 'code' });

    const seconds = PLAN_SECONDS[row.plan];
    const expiresAt = seconds ? ctx.now + seconds : null;
    if (!(await ctx.db.redeemAccessCode(code, user.id, expiresAt, ctx.now))) {
      throw new ApiError(409, 'CODE_USED', { field: 'code' }); // кто-то успел раньше
    }
    return json({ ok: true, plan: row.plan, expires_at: expiresAt });
  },
});
