import { SESSION_COOKIE, clearSessionCookie, getCookie, json, route } from '../../_lib/http.js';
import { sha256Hex } from '../../_lib/crypto.js';

export const onRequest = route({
  async POST(ctx) {
    const token = getCookie(ctx.request, SESSION_COOKIE);
    if (token) await ctx.db.deleteSession(await sha256Hex(token));
    return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() });
  },
});
