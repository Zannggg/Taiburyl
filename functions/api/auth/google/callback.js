import { getCookie, route } from '../../../_lib/http.js';
import { NO_PASSWORD, limit, startSession } from '../../../_lib/auth.js';
import { STATE_COOKIE, clearStateCookie, exchangeCode, googleConfig, readState, redirectUri } from '../../../_lib/google.js';
import { isUniqueViolation } from '../../../_lib/db.js';

// Возврат с Google: ?code&state. Итог — переход на сайт: #adult (вошли), #google-consent (новому пользователю нужно
// согласие и подтверждение «я взрослый» — их ставят на сайте до перехода), #google-fail (любая ошибка).
export const onRequest = route({
  async GET(ctx) {
    const secure = ctx.url.protocol === 'https:';
    const go = (hash, extra) => {
      const h = new Headers({ location: `${ctx.url.origin}/#${hash}`, 'cache-control': 'no-store' });
      h.append('set-cookie', clearStateCookie(secure));
      if (extra) h.append('set-cookie', extra);
      return new Response(null, { status: 302, headers: h });
    };
    const cfg = googleConfig(ctx.env);
    const st = readState(getCookie(ctx.request, STATE_COOKIE));
    const q = ctx.url.searchParams;
    if (!cfg || !st || !q.get('state') || q.get('state') !== st.state || !q.get('code')) return go('google-fail');
    await limit(ctx, 'google-ip', ctx.ip, 30, 600);
    const g = await exchangeCode(cfg, q.get('code'), redirectUri(ctx.url), ctx.now);
    if (!g) return go('google-fail');

    let user = await ctx.db.getUserByGoogleSub(g.sub);
    if (!user) {
      const byEmail = await ctx.db.getUserByEmail(g.email);
      if (byEmail) {
        // email подтверждён Google: тот же человек, привязываем Google к существующему аккаунту
        await ctx.db.setUserGoogle(byEmail.id, g.sub, g.name);
        user = byEmail;
      } else {
        const d = st.data || {};
        if (!d.role || !d.consent || d.adult !== true) return go('google-consent');
        const self = d.role === 'self';
        if (self && !(await ctx.db.selfReady())) return go('google-fail');
        try {
          const id = await ctx.db.createUser({ email: g.email, password_hash: NO_PASSWORD, role: self ? 'parent' : d.role, self, lang: d.lang === 'ru' ? 'ru' : 'kk',
            consent_version: d.consent, now: ctx.now, name: g.name, google_sub: g.sub });
          user = { id };
        } catch (e) {
          if (!isUniqueViolation(e)) throw e;
          return go('google-fail');
        }
      }
    }
    return go('adult', await startSession(ctx, user.id));
  },
});
