// Поднимает настоящий workerd через `wrangler pages dev` с локальной D1 и даёт HTTP-клиент с cookie.
import { spawn, execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const STATE = join(ROOT, 'tests', '.state');
export const PORT = 8799;
export const BASE = `http://127.0.0.1:${PORT}`;

let proc;
// Вход через Google в тестах: обмен кода идёт в заглушку на GOOGLE_MOCK_PORT (tests/google.test.js)
export const GOOGLE_MOCK_PORT = 8797;
export const ADMIN_EMAIL = 'admin@example.com';
// Права админа — только по id аккаунта (ADMIN_USER_IDS). ADMIN_EMAILS задан намеренно: тесты проверяют, что он прав не даёт.
export const ADMIN_ID = 'test-admin-id-0001';
export const OLD_ADMIN_EMAIL = 'old-admin@example.com';
const GOOGLE_BINDINGS = [`ADMIN_USER_IDS=${ADMIN_ID}, second-admin-id`, `ADMIN_EMAILS=${ADMIN_EMAIL}, ${OLD_ADMIN_EMAIL}`, 'GOOGLE_CLIENT_ID=test-client', 'GOOGLE_CLIENT_SECRET=test-secret', `GOOGLE_TOKEN_URL=http://127.0.0.1:${GOOGLE_MOCK_PORT}/token`];

export async function startServer() {
  rmSync(STATE, { recursive: true, force: true });
  execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'taiburyl', '--local', '--persist-to', STATE],
    { cwd: ROOT, stdio: 'ignore' });
  proc = spawn('npx', ['wrangler', 'pages', 'dev', 'tests/public', '--port', String(PORT), '--persist-to', STATE,
    '--ip', '127.0.0.1', ...GOOGLE_BINDINGS.flatMap((b) => ['--binding', b])], { cwd: ROOT, stdio: 'ignore', detached: true });
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`${BASE}/api/auth/me`);
      if (r.status === 401) return;
    } catch { /* ещё не поднялся */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('wrangler pages dev не запустился');
}

export function stopServer() {
  if (proc) { try { process.kill(-proc.pid); } catch { proc.kill(); } }
}

let ipCounter = 1;
// Клиент со своим cookie-хранилищем и своим «IP» (заголовок CF-Connecting-IP), чтобы лимиты не мешали друг другу.
export function client({ ip } = {}) {
  const jar = {};
  const myIp = ip || `10.0.${(ipCounter >> 8) & 255}.${ipCounter++ & 255}`;
  async function call(method, path, body, headers = {}) {
    const h = { 'cf-connecting-ip': myIp, ...headers };
    if (body !== undefined) h['content-type'] = 'application/json';
    const cookie = Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
    if (cookie) h.cookie = cookie;
    const send = () => fetch(BASE + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    // Сервер закрывает простаивающие keep-alive соединения (~5 с); после долгого `npx wrangler` в тесте undici берёт уже закрытое
    // соединение из пула и падает с UND_ERR_SOCKET (на Node 26 — ECONNRESET) до отправки запроса. Один повтор это лечит.
    let res;
    try { res = await send(); } catch (e) { if (e.cause && (e.cause.code === 'UND_ERR_SOCKET' || e.cause.code === 'ECONNRESET')) res = await send(); else throw e; }
    const sc = res.headers.get('set-cookie');
    if (sc) {
      const [pair] = sc.split(';');
      const [k, v] = pair.split('=');
      if (/Max-Age=0/i.test(sc) || !v) delete jar[k]; else jar[k] = v;
    }
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { /* не JSON */ }
    return { status: res.status, data, headers: res.headers, setCookie: sc };
  }
  return {
    ip: myIp, jar,
    get: (p, h) => call('GET', p, undefined, h),
    post: (p, b, h) => call('POST', p, b ?? {}, h),
    put: (p, b, h) => call('PUT', p, b ?? {}, h),
    del: (p, b, h) => call('DELETE', p, b, h),
  };
}

let n = 0;
export const uniqueEmail = (p = 'u') => `${p}${Date.now()}${n++}@example.com`;
export const PASSWORD = 'correct-horse-9';

export async function register(c, role = 'parent', email = uniqueEmail(role)) {
  const r = await c.post('/api/auth/register', {
    email, password: PASSWORD, role, lang: 'kk', consent_version: '2026-01', adult_confirmed: true,
  });
  if (r.status !== 201) throw new Error(`register failed: ${r.status} ${JSON.stringify(r.data)}`);
  return { email, user: r.data.user };
}

// Делает аккаунт с этим email администратором: меняет его id на ADMIN_ID (сессии удаляются — потом нужен новый вход).
export function makeAdmin(email) {
  const e = email.replace(/'/g, "''");
  execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--command',
    `DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = '${e}'); UPDATE users SET id = '${ADMIN_ID}' WHERE email = '${e}';`],
    { cwd: ROOT, stdio: 'pipe' });
}

// Прежний кабинет по ключу (группа или семья без аккаунта). Через API такие больше не создаются (POST /api/space → 410),
// поэтому тесты кладут его прямо в локальную D1 — так же, как он лежит у прежних пользователей. → { key, space }
export async function seedSpace(type = 'group', name = 'Шахмат клубы', track = 'tales', state = STATE) {
  const { generateKey, generateCode, normalizeKey } = await import('../functions/_lib/codes.js');
  const { keyHash } = await import('../functions/_lib/space.js');
  const key = generateKey(), id = crypto.randomUUID(), join_code = generateCode(6), now = Math.floor(Date.now() / 1000);
  const h = await keyHash(normalizeKey(key));
  const esc = (s) => String(s).replace(/'/g, "''");
  execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', state, '--command',
    `INSERT INTO groups (id, type, teacher_id, name, join_code, key_hash, created_at, last_active_at, track) VALUES ('${id}', '${type}', NULL, '${esc(name)}', '${join_code}', '${h}', ${now}, ${now}, '${type === 'group' ? track : 'tales'}')`],
    { cwd: ROOT, stdio: 'pipe' });
  return { key, space: { id, type, name, join_code, track: type === 'group' ? track : 'tales', created_at: now, last_active_at: now } };
}
