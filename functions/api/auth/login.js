import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { hashPassword, iterationsFor, verifyPassword } from '../../_lib/crypto.js';
import { limit, maybePurge, publicUser, startSession } from '../../_lib/auth.js';
import * as v from '../../_lib/validate.js';

export const onRequest = route({
  async POST(ctx) {
    const body = await readJson(ctx.request);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
    const password = v.passwordInput(body.password);

    await limit(ctx, 'login-ip', ctx.ip, 30, 900);
    const emailKey = await limit(ctx, 'login-email', email, 10, 900);
    await maybePurge(ctx);

    const user = email ? await ctx.db.getUserByEmail(email) : null;
    if (!user) {
      await hashPassword(password, iterationsFor(ctx.env)); // выравниваем время ответа
      throw new ApiError(401, 'BAD_CREDENTIALS');
    }
    const { ok, needsRehash } = await verifyPassword(password, user.password_hash, ctx.env);
    if (!ok) throw new ApiError(401, 'BAD_CREDENTIALS');

    if (needsRehash) await ctx.db.setPasswordHash(user.id, await hashPassword(password, iterationsFor(ctx.env)));
    await ctx.db.clearRate(emailKey);
    const cookie = await startSession(ctx, user.id);
    return json({ user: publicUser(user) }, 200, { 'set-cookie': cookie });
  },
});
