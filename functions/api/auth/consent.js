// POST /api/auth/consent { consent_version, adult_confirmed: true } — повторное согласие с новой версией политики
// (экран при входе взрослого, если его consent_version не совпадает с текущей версией на сайте). Детей по коду не касается.
import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { publicUser, requireUser } from '../../_lib/auth.js';

export const onRequest = route({
  async POST(ctx) {
    const user = await requireUser(ctx);
    const body = await readJson(ctx.request);
    if (typeof body.consent_version !== 'string' || !/^[A-Za-z0-9._-]{1,20}$/.test(body.consent_version)) {
      throw new ApiError(400, 'CONSENT_REQUIRED', { field: 'consent_version' });
    }
    if (body.adult_confirmed !== true) throw new ApiError(400, 'ADULT_REQUIRED', { field: 'adult_confirmed' });
    await ctx.db.setConsent(user.id, body.consent_version, ctx.now);
    return json({ user: publicUser(await ctx.db.getUserById(user.id)) });
  },
});
