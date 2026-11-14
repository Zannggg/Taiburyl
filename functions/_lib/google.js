// Вход через Google (OAuth 2.0 / OpenID Connect, поток authorization code). Берём только email, имя и постоянный id ('sub').
// Секреты Cloudflare Pages: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET. Для тестов адреса Google можно подменить:
// GOOGLE_AUTH_URL, GOOGLE_TOKEN_URL. Без секретов вход через Google просто недоступен (#google-fail).
import { newToken } from './crypto.js';

export const STATE_COOKIE = 'tb_gstate';
export const SCOPE = 'openid email profile';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

export const googleConfig = (env) => (env && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? {
  clientId: env.GOOGLE_CLIENT_ID, secret: env.GOOGLE_CLIENT_SECRET,
  authUrl: env.GOOGLE_AUTH_URL || 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token',
} : null);

export const redirectUri = (url) => `${url.origin}/api/auth/google/callback`;

const b64u = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));

// Состояние входа живёт 10 минут в HttpOnly-cookie: случайный state (защита от подделки запроса) + выбор на сайте
// (роль, язык, согласие с политикой, подтверждение «я взрослый»).
export function stateCookie(data, secure) {
  const state = newToken();
  const value = `${state}.${b64u(unescape(encodeURIComponent(JSON.stringify(data))))}`;
  return { state, cookie: `${STATE_COOKIE}=${value}; Max-Age=600; Path=/api/auth/google; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Lax` };
}
export const clearStateCookie = (secure) => `${STATE_COOKIE}=; Max-Age=0; Path=/api/auth/google; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Lax`;
export function readState(raw) {
  if (!raw) return null;
  const i = raw.indexOf('.');
  if (i < 1) return null;
  try { return { state: raw.slice(0, i), data: JSON.parse(decodeURIComponent(escape(unb64u(raw.slice(i + 1))))) }; } catch { return null; }
}

// Обмен кода на токены. ID-токен получен напрямую от Google по TLS (OIDC Core 3.1.3.7): подпись не проверяем,
// но проверяем издателя, адресата, срок и подтверждённый email.
export async function exchangeCode(cfg, code, redirect, now) {
  const r = await fetch(cfg.tokenUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: cfg.clientId, client_secret: cfg.secret, redirect_uri: redirect, grant_type: 'authorization_code' }),
  });
  if (!r.ok) return null;
  const tok = await r.json().catch(() => null);
  const parts = tok && typeof tok.id_token === 'string' ? tok.id_token.split('.') : [];
  if (parts.length !== 3) return null;
  let p;
  try { p = JSON.parse(decodeURIComponent(escape(unb64u(parts[1])))); } catch { return null; }
  const aud = Array.isArray(p.aud) ? p.aud : [p.aud];
  if (!ISSUERS.includes(p.iss) || !aud.includes(cfg.clientId) || !(p.exp > now)) return null;
  if (!(p.email_verified === true || p.email_verified === 'true') || typeof p.email !== 'string' || typeof p.sub !== 'string') return null;
  return { sub: p.sub.slice(0, 64), email: p.email.trim().toLowerCase(), name: typeof p.name === 'string' ? p.name.trim().slice(0, 100) : null };
}
