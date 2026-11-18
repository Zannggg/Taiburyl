import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { hashPassword, iterationsFor } from '../../_lib/crypto.js';
import { isUniqueViolation } from '../../_lib/db.js';
import { limit, maybePurge, publicUser, startSession } from '../../_lib/auth.js';
import * as v from '../../_lib/validate.js';

export const onRequest = route({
  async POST(ctx) {
    const body = await readJson(ctx.request);
    const email = v.email(body.email);
    const password = v.password(body.password);
    const role = v.oneOf(body.role, v.REG_ROLES, 'INVALID_ROLE', 'role');
    const lang = v.oneOf(body.lang, v.LANGS, 'INVALID_LANG', 'lang');
    if (typeof body.consent_version !== 'string' || !/^[A-Za-z0-9._-]{1,20}$/.test(body.consent_version)) {
      throw new ApiError(400, 'CONSENT_REQUIRED', { field: 'consent_version' });
    }
    if (body.adult_confirmed !== true) throw new ApiError(400, 'ADULT_REQUIRED', { field: 'adult_confirmed' });

    await limit(ctx, 'reg-ip', ctx.ip, 10, 3600);
    await limit(ctx, 'reg-email', email, 3, 3600);
    await maybePurge(ctx);

    if (role === 'self' && !(await ctx.db.selfReady())) throw new ApiError(503, 'NOT_AVAILABLE');   // миграция 0007 ещё не применена
    if (await ctx.db.getUserByEmail(email)) throw new ApiError(409, 'EMAIL_TAKEN', { field: 'email' });
    const password_hash = await hashPassword(password, iterationsFor(ctx.env));
    let userId;
    try {
      userId = await ctx.db.createUser({ email, password_hash, role: role === 'self' ? 'parent' : role, self: role === 'self', lang, consent_version: body.consent_version, now: ctx.now });
    } catch (e) {
      if (isUniqueViolation(e)) throw new ApiError(409, 'EMAIL_TAKEN', { field: 'email' });
      throw e;
    }
    const cookie = await startSession(ctx, userId);
    return json({ user: publicUser(await ctx.db.getUserById(userId)) }, 201, { 'set-cookie': cookie });
  },
});
