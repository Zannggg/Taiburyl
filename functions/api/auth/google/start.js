import { route } from '../../../_lib/http.js';
import { currentUser, limit } from '../../../_lib/auth.js';
import { SCOPE, googleConfig, redirectUri, stateCookie } from '../../../_lib/google.js';
import * as v from '../../../_lib/validate.js';

const back = (url, hash) => new Response(null, { status: 302, headers: { location: `${url.origin}/#${hash}`, 'cache-control': 'no-store' } });

export const onRequest = route({
  // Переход на страницу Google. Параметры: role (parent|teacher), lang (kk|ru), consent (версия политики), adult=1 — нужны только при первом входе.
  // link=1 — привязать Google к аккаунту, в который уже вошли (кнопка в профиле). Без входа — #google-link-fail.
  async GET(ctx) {
    const cfg = googleConfig(ctx.env);
    if (!cfg) return back(ctx.url, ctx.url.searchParams.get('link') === '1' ? 'google-link-fail' : 'google-fail');
    await limit(ctx, 'google-ip', ctx.ip, 30, 600);
    const q = ctx.url.searchParams;
    if (q.get('link') === '1') {
      const me = await currentUser(ctx);
      if (!me) return back(ctx.url, 'google-link-fail');
      const { state, cookie } = stateCookie({ link: me.id }, ctx.url.protocol === 'https:');
      const to = new URL(cfg.authUrl);
      to.search = new URLSearchParams({ client_id: cfg.clientId, redirect_uri: redirectUri(ctx.url), response_type: 'code', scope: SCOPE, state, prompt: 'select_account' }).toString();
      return new Response(null, { status: 302, headers: { location: to.toString(), 'set-cookie': cookie, 'cache-control': 'no-store' } });
    }
    const data = {
      role: v.REG_ROLES.includes(q.get('role')) ? q.get('role') : null,
      lang: v.LANGS.includes(q.get('lang')) ? q.get('lang') : 'kk',
      consent: /^[A-Za-z0-9._-]{1,20}$/.test(q.get('consent') || '') ? q.get('consent') : null,
      adult: q.get('adult') === '1',
    };
    const secure = ctx.url.protocol === 'https:';
    const { state, cookie } = stateCookie(data, secure);
    const to = new URL(cfg.authUrl);
    to.search = new URLSearchParams({ client_id: cfg.clientId, redirect_uri: redirectUri(ctx.url), response_type: 'code', scope: SCOPE, state, prompt: 'select_account' }).toString();
    return new Response(null, { status: 302, headers: { location: to.toString(), 'set-cookie': cookie, 'cache-control': 'no-store' } });
  },
});
