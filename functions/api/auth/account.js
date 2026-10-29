import { ApiError, clearSessionCookie, json, readJson, route } from '../../_lib/http.js';
import { verifyPassword } from '../../_lib/crypto.js';
import { limit, requireUser } from '../../_lib/auth.js';
import * as v from '../../_lib/validate.js';

export const onRequest = route({
  // Удаляет пользователя, сессии, детей с прогрессом и группы (оставшиеся в группах дети отвязываются).
  async DELETE(ctx) {
    const user = await requireUser(ctx);
    const body = await readJson(ctx.request);
    const password = v.passwordInput(body.password);
    await limit(ctx, 'pw-user', user.id, 5, 900);

    const { ok } = await verifyPassword(password, user.password_hash, ctx.env);
    if (!ok) throw new ApiError(403, 'WRONG_PASSWORD', { field: 'password' });

    await ctx.db.deleteUserCascade(user.id);
    return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() });
  },
});
