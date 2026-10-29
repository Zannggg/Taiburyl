import { ApiError, SESSION_COOKIE, getCookie, json, readJson, route } from '../../_lib/http.js';
import { hashPassword, iterationsFor, sha256Hex, verifyPassword } from '../../_lib/crypto.js';
import { limit, requireUser } from '../../_lib/auth.js';
import * as v from '../../_lib/validate.js';

export const onRequest = route({
  async POST(ctx) {
    const user = await requireUser(ctx);
    const body = await readJson(ctx.request);
    const current = v.passwordInput(body.current_password, 'current_password');
    const next = v.password(body.new_password, 'new_password');
    const key = await limit(ctx, 'pw-user', user.id, 5, 900);

    const { ok } = await verifyPassword(current, user.password_hash, ctx.env);
    if (!ok) throw new ApiError(403, 'WRONG_PASSWORD', { field: 'current_password' });

    await ctx.db.setPasswordHash(user.id, await hashPassword(next, iterationsFor(ctx.env)));
    // остальные устройства разлогиниваются, текущее остаётся
    await ctx.db.deleteUserSessionsExcept(user.id, await sha256Hex(getCookie(ctx.request, SESSION_COOKIE)));
    await ctx.db.clearRate(key);
    return json({ ok: true });
  },
});
