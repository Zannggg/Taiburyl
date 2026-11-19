import { getCookie, route } from '../../../_lib/http.js';
import { NO_PASSWORD, currentUser, limit, startSession } from '../../../_lib/auth.js';
import { STATE_COOKIE, clearStateCookie, exchangeCode, googleConfig, readState, redirectUri } from '../../../_lib/google.js';
import { isUniqueViolation } from '../../../_lib/db.js';

// Возврат с Google: ?code&state. Итог — переход на сайт: #adult (вошли), #google-consent (новому пользователю нужно
// согласие и подтверждение «я взрослый» — их ставят на сайте до перехода), #google-exists (email уже занят аккаунтом
// без этого Google: автоматически НЕ привязываем — войдите паролем и привяжите Google в профиле), #google-fail (ошибка).
// Привязка из профиля (state.link = id вошедшего): #google-linked, #google-link-taken (этот Google уже у другого
// аккаунта), #google-link-fail (сессия не та / нет входа).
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

    const d = st.data || {};
    if (d.link) {
      // привязка: только для того же вошедшего пользователя, который нажал кнопку в профиле
      const me = await currentUser(ctx);
      if (!me || me.id !== d.link) return go('google-link-fail');
      const owner = await ctx.db.getUserByGoogleSub(g.sub);
      if (owner && owner.id !== me.id) return go('google-link-taken');
      try { await ctx.db.setUserGoogle(me.id, g.sub, g.name); } catch (e) {
        if (!isUniqueViolation(e)) throw e;
        return go('google-link-taken');
      }
      return go('google-linked');
    }

    let user = await ctx.db.getUserByGoogleSub(g.sub);
    if (!user) {
      const byEmail = await ctx.db.getUserByEmail(g.email);
      if (byEmail) {
        // email уже занят. Совпадение email — не доказательство, что это тот же человек (почту могли переназначить,
        // аккаунт мог быть создан чужим паролем): автоматически не привязываем и не входим.
        return go('google-exists');
      } else {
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
