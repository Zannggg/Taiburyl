// HTTP-обвязка: JSON-ответы, ошибки с кодами, cookie, диспетчер методов.
import { createDb } from './db.js';

export class ApiError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export const SESSION_COOKIE = 'tb_session';
export const SESSION_TTL = 30 * 86400;

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

export function errorResponse(err) {
  const { status, code, extra } = err;
  const headers = {};
  if (code === 'RATE_LIMITED' && extra.retry_after) headers['retry-after'] = String(extra.retry_after);
  return json({ error: { code, ...extra } }, status, headers);
}

export async function readJson(request) {
  const type = request.headers.get('content-type') || '';
  if (!type.toLowerCase().startsWith('application/json')) throw new ApiError(415, 'BAD_REQUEST', { field: 'content-type' });
  const text = await request.text();
  if (text.length > 256 * 1024) throw new ApiError(413, 'BAD_REQUEST', { field: 'body' });
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw new ApiError(400, 'BAD_REQUEST', { field: 'body' });
  }
}

export function getCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export const sessionCookie = (token) =>
  `${SESSION_COOKIE}=${token}; Max-Age=${SESSION_TTL}; Path=/; HttpOnly; Secure; SameSite=Lax`;
export const clearSessionCookie = () => `${SESSION_COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`;

export const clientIp = (request) => request.headers.get('cf-connecting-ip') || 'unknown';
export const nowSec = () => Math.floor(Date.now() / 1000);

// route({ GET: fn, POST: fn }) → onRequest. Контекст обработчика: { request, env, params, url, db, now, ip }.
export function route(handlers) {
  return async ({ request, env, params }) => {
    try {
      const method = request.method;
      const handler = handlers[method];
      if (!handler) throw new ApiError(405, 'METHOD_NOT_ALLOWED');
      if (method !== 'GET' && method !== 'HEAD') {
        // Защита от CSRF сверх SameSite=Lax: Origin, если он есть, должен совпадать с хостом.
        const origin = request.headers.get('origin');
        if (origin && origin !== new URL(request.url).origin) throw new ApiError(403, 'BAD_ORIGIN');
      }
      if (!env.DB) throw new ApiError(500, 'INTERNAL');
      const ctx = {
        request, env, params: params || {}, url: new URL(request.url),
        db: createDb(env.DB), now: nowSec(), ip: clientIp(request),
      };
      const res = await handler(ctx);
      return res;
    } catch (err) {
      if (err instanceof ApiError) return errorResponse(err);
      // Логируем только тип и текст ошибки движка; тела запросов, email и пароли не логируются.
      console.error('unhandled', err && err.name, String((err && err.message) || '').slice(0, 160));
      return errorResponse(new ApiError(500, 'INTERNAL'));
    }
  };
}
