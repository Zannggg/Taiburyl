// Пароли, токены, хеши. Только Web Crypto — работает в Workers и Node.
const enc = new TextEncoder();

// Workers отказывается считать PBKDF2 больше 100000 итераций.
export const MAX_ITERATIONS = 100000;
export const ALGO = 'pbkdf2-sha256';

export function iterationsFor(env) {
  const n = parseInt(env && env.PBKDF2_ITERATIONS, 10);
  if (!Number.isFinite(n)) return MAX_ITERATIONS;
  return Math.max(1000, Math.min(MAX_ITERATIONS, n));
}

export function b64(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
export function unb64(str) {
  const s = atob(str);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

export const randomHex = (n) => toHex(crypto.getRandomValues(new Uint8Array(n)));
export const newId = () => crypto.randomUUID();
// Токен сессии/группы: 32 байта (256 бит), url-safe base64
export function newToken() {
  return b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256Hex(str) {
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(str))));
}

async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// Формат: алгоритм$итерации$соль(base64)$хеш(base64)
export async function hashPassword(password, iterations) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, iterations);
  return `${ALGO}$${iterations}$${b64(salt)}$${b64(hash)}`;
}

// Реестр проверяющих функций. При переезде на другой алгоритм (argon2, bcrypt) добавляется
// сюда новая запись; старые хеши проверяются как есть и перехешируются при входе (см. docs/MIGRATION.md).
const VERIFIERS = {
  [ALGO]: async (password, iterStr, saltB64, hashB64) => {
    const iterations = parseInt(iterStr, 10);
    if (!Number.isInteger(iterations) || iterations < 1 || iterations > MAX_ITERATIONS) return false;
    const expected = unb64(hashB64);
    const actual = await pbkdf2(password, unb64(saltB64), iterations);
    return timingSafeEqual(expected, actual);
  },
};

// → { ok, needsRehash }
export async function verifyPassword(password, stored, env) {
  const parts = String(stored).split('$');
  const verify = VERIFIERS[parts[0]];
  if (!verify || parts.length !== 4) return { ok: false, needsRehash: false };
  let ok = false;
  try {
    ok = await verify(password, parts[1], parts[2], parts[3]);
  } catch {
    ok = false;
  }
  const needsRehash = ok && (parts[0] !== ALGO || parseInt(parts[1], 10) < iterationsFor(env));
  return { ok, needsRehash };
}
