// Вход через Google (с заглушкой обмена кода) и привязка группы по ключу к аккаунту учителя; вход в кабинет группы по сессии;
// удаление аккаунта не удаляет группы по ключу.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { startServer, stopServer, client, register, BASE, GOOGLE_MOCK_PORT } from './helpers.js';

let mock;
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
before(async () => {
  // код = base64url(claims): заглушка возвращает id_token с этими данными; секрет и redirect_uri проверяются
  mock = http.createServer((req, res) => {
    let body = ''; req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const f = new URLSearchParams(body);
      if (req.url !== '/token' || f.get('client_secret') !== 'test-secret' || f.get('grant_type') !== 'authorization_code' || !/\/api\/auth\/google\/callback$/.test(f.get('redirect_uri') || '')) {
        res.writeHead(400); res.end('{}'); return;
      }
      const claims = JSON.parse(Buffer.from(f.get('code'), 'base64url').toString());
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id_token: `${b64u({ alg: 'RS256' })}.${b64u(claims)}.sig` }));
    });
  });
  await new Promise((r) => mock.listen(GOOGLE_MOCK_PORT, '127.0.0.1', r));
  await startServer();
});
after(() => { stopServer(); mock.close(); });

const now = () => Math.floor(Date.now() / 1000);
const claims = (o) => ({ iss: 'https://accounts.google.com', aud: 'test-client', exp: now() + 600, email_verified: true, ...o });
let ipN = 1;
// полный проход: /start (cookie со state) → /callback с кодом; возвращает { hash, cookie сессии }
async function google(params, cl, tamper) {
  const ip = `10.9.0.${ipN++}`;
  const s = await fetch(`${BASE}/api/auth/google/start?${new URLSearchParams(params)}`, { redirect: 'manual', headers: { 'cf-connecting-ip': ip } });
  assert.equal(s.status, 302);
  const to = new URL(s.headers.get('location'));
  const st = s.headers.get('set-cookie').split(';')[0];
  let state = to.searchParams.get('state');
  if (tamper) state = 'x' + state;
  const c = await fetch(`${BASE}/api/auth/google/callback?code=${b64u(cl)}&state=${state}`, { redirect: 'manual', headers: { cookie: st, 'cf-connecting-ip': ip } });
  assert.equal(c.status, 302);
  const sess = (c.headers.getSetCookie() || []).map((x) => x.split(';')[0]).find((x) => x.startsWith('tb_session=') && x.length > 12);
  return { to, hash: new URL(c.headers.get('location')).hash, session: sess };
}
const me = async (cookie) => (await fetch(`${BASE}/api/auth/me`, { headers: { cookie } })).json();

test('Google: на страницу Google уходят только client_id, redirect_uri, scope openid email profile и state', async () => {
  const s = await fetch(`${BASE}/api/auth/google/start`, { redirect: 'manual' });
  const to = new URL(s.headers.get('location'));
  assert.equal(to.origin + to.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.deepEqual([...to.searchParams.keys()].sort(), ['client_id', 'prompt', 'redirect_uri', 'response_type', 'scope', 'state']);
  assert.equal(to.searchParams.get('scope'), 'openid email profile');
  assert.equal(to.searchParams.get('redirect_uri'), `${BASE}/api/auth/google/callback`);
  assert.match(s.headers.get('set-cookie'), /^tb_gstate=[^;]+; Max-Age=600; Path=\/api\/auth\/google; HttpOnly;/);
});

test('Google: новый пользователь — нужно согласие и «я взрослый»; с ними создаётся аккаунт без пароля, с именем', async () => {
  const email = `g${Date.now()}@example.com`;
  const cl = claims({ sub: 'sub-' + Date.now(), email, name: 'Айгерім Сапарова' });
  assert.equal((await google({}, cl)).hash, '#google-consent', 'без согласия аккаунт не создаётся');
  const r = await google({ role: 'teacher', lang: 'ru', consent: '2026-11-v5', adult: '1' }, cl);
  assert.equal(r.hash, '#adult'); assert.ok(r.session);
  const u = (await me(r.session)).user;
  assert.deepEqual({ email: u.email, role: u.role, lang: u.lang, name: u.name, google: u.google, has_password: u.has_password, consent: u.consent_version },
    { email, role: 'teacher', lang: 'ru', name: 'Айгерім Сапарова', google: true, has_password: false, consent: '2026-11-v5' });
  // повторный вход — тот же аккаунт, согласие уже не нужно
  const again = await google({}, cl);
  assert.equal(again.hash, '#adult'); assert.equal((await me(again.session)).user.id, u.id);
  // пароля нет: вход по паролю невозможен; удаление — по явному подтверждению
  assert.equal((await client().post('/api/auth/login', { email, password: '!' })).status, 401);
  const del = (b) => fetch(`${BASE}/api/auth/account`, { method: 'DELETE', headers: { cookie: again.session, 'content-type': 'application/json' }, body: JSON.stringify(b) });
  assert.equal((await del({})).status, 400);
  assert.equal((await del({ confirm: true })).status, 200);
  assert.equal((await fetch(`${BASE}/api/auth/me`, { headers: { cookie: again.session } })).status, 401);
});

test('Google: email уже зарегистрирован паролем — не привязываем и не входим (#google-exists), аккаунт не меняется', async () => {
  const c = client();
  const { email, user } = await register(c, 'parent');
  const sub = 'sub-p-' + Date.now();
  const r = await google({ role: 'parent', consent: '2026-11-v6', adult: '1' }, claims({ sub, email: email.toUpperCase(), name: 'Ата' }));
  assert.equal(r.hash, '#google-exists');
  assert.equal(r.session, undefined, 'сессия не выдана');
  const u = (await c.get('/api/auth/me')).data.user;
  assert.equal(u.id, user.id); assert.equal(u.google, false); assert.equal(u.has_password, true);
  // повтор — то же самое: Google так и не привязался
  assert.equal((await google({}, claims({ sub, email }))).hash, '#google-exists');
});

test('Google: привязка из профиля — только для вошедшего; затем вход через Google в тот же аккаунт', async () => {
  // без входа
  const anon = await fetch(`${BASE}/api/auth/google/start?link=1`, { redirect: 'manual' });
  assert.equal(new URL(anon.headers.get('location')).hash, '#google-link-fail');
  const c = client();
  const { email, user } = await register(c, 'teacher');
  const sess = `tb_session=${c.jar.tb_session}`;
  const sub = 'sub-link-' + Date.now();
  const link = async (cl, cookie = sess) => {
    const ip = `10.9.1.${ipN++}`;
    const s = await fetch(`${BASE}/api/auth/google/start?link=1`, { redirect: 'manual', headers: { cookie, 'cf-connecting-ip': ip } });
    const st = s.headers.get('set-cookie').split(';')[0];
    const state = new URL(s.headers.get('location')).searchParams.get('state');
    return { st, state, ip, done: (cookie2 = cookie) => fetch(`${BASE}/api/auth/google/callback?code=${b64u(cl)}&state=${state}`, { redirect: 'manual', headers: { cookie: `${st}; ${cookie2}`, 'cf-connecting-ip': ip } }) };
  };
  // state начат одним пользователем, а возврат пришёл без его сессии — отказ
  const a = await link(claims({ sub, email: 'other-' + email }));
  assert.equal(new URL((await a.done('x=1')).headers.get('location')).hash, '#google-link-fail');
  assert.equal((await c.get('/api/auth/me')).data.user.google, false);
  // нормальная привязка (email в Google может отличаться от email аккаунта)
  const b = await link(claims({ sub, email: 'other-' + email, name: 'Мұғалім' }));
  assert.equal(new URL((await b.done()).headers.get('location')).hash, '#google-linked');
  const u = (await c.get('/api/auth/me')).data.user;
  assert.equal(u.google, true); assert.equal(u.has_password, true);
  // вход через этот Google — в тот же аккаунт
  const g = await google({}, claims({ sub, email: 'other-' + email }));
  assert.equal(g.hash, '#adult'); assert.equal((await me(g.session)).user.id, user.id);
  // тот же Google к другому аккаунту — нельзя
  const c2 = client(); await register(c2, 'parent');
  const d = await link(claims({ sub, email: 'x@example.com' }), `tb_session=${c2.jar.tb_session}`);
  assert.equal(new URL((await d.done()).headers.get('location')).hash, '#google-link-taken');
  assert.equal((await c2.get('/api/auth/me')).data.user.google, false);
});

test('Google: неверный state, чужой адресат, неподтверждённый email, просроченный токен — #google-fail', async () => {
  const p = { role: 'parent', consent: 'v', adult: '1' };
  assert.equal((await google(p, claims({ sub: 's1', email: 'a@example.com' }), true)).hash, '#google-fail');
  assert.equal((await google(p, claims({ sub: 's2', email: 'b@example.com', aud: 'other' }))).hash, '#google-fail');
  assert.equal((await google(p, claims({ sub: 's3', email: 'c@example.com', email_verified: false }))).hash, '#google-fail');
  assert.equal((await google(p, claims({ sub: 's4', email: 'd@example.com', exp: now() - 5 }))).hash, '#google-fail');
  assert.equal((await google(p, claims({ sub: 's5', email: 'e@example.com', iss: 'https://evil.example' }))).hash, '#google-fail');
  const cb = await fetch(`${BASE}/api/auth/google/callback?code=x&state=y`, { redirect: 'manual' });
  assert.equal(new URL(cb.headers.get('location')).hash, '#google-fail', 'без cookie со state');
});

test('привязка группы по ключу к аккаунту учителя; кабинет группы по сессии; удаление аккаунта оставляет группу по ключу', async () => {
  const sp = await client().post('/api/space', { type: 'group', name: 'Клуб', track: 'puzzles' });
  const key = sp.data.key;
  await client().post('/api/space/children', { nickname: 'Тұлпар', avatar: 'at' }, { 'x-space-key': key });
  const t = client(); await register(t, 'teacher');
  const p = client(); await register(p, 'parent');
  assert.equal((await p.post('/api/space/link', { key })).data.error.code, 'TEACHER_ONLY');
  assert.equal((await t.post('/api/space/link', { key: 'TAY-AAAA-BBBB-CCCC' })).data.error.code, 'KEY_INVALID');
  const fam = await client().post('/api/space', { type: 'family', name: 'Отбасы' });
  assert.equal((await t.post('/api/space/link', { key: fam.data.key })).data.error.code, 'PARENT_ONLY', 'семью привязывает только родитель');
  // P5: семья по ключу привязывается к аккаунту родителя и открывается по сессии
  const lf = await p.post('/api/space/link', { key: fam.data.key });
  assert.equal(lf.status, 200); assert.equal(lf.data.group.type, 'family');
  const pg = await p.get('/api/groups'); assert.deepEqual(pg.data.groups.map((g) => [g.id, g.type, g.by_key]), [[fam.data.space.id, 'family', 1]]);
  const fc = await p.get('/api/space', { 'x-space-id': fam.data.space.id }); assert.equal(fc.status, 200); assert.equal(fc.data.space.type, 'family');
  assert.equal((await t.get('/api/space', { 'x-space-id': fam.data.space.id })).status, 404, 'чужой аккаунт — нет доступа');
  const l = await t.post('/api/space/link', { key: key.toLowerCase() });
  assert.equal(l.status, 200); assert.equal(l.data.group.id, sp.data.space.id);
  assert.equal((await t.post('/api/space/link', { key })).status, 200, 'повторная привязка безопасна');
  const t2 = client(); await register(t2, 'teacher');
  assert.equal((await t2.post('/api/space/link', { key })).data.error.code, 'GROUP_TAKEN');
  const groups = (await t.get('/api/groups')).data.groups;
  assert.equal(groups.length, 1); assert.equal(groups[0].by_key, 1); assert.equal(groups[0].track, 'puzzles');
  // кабинет по сессии: X-Space-Id вместо ключа
  const cab = await t.get('/api/space', { 'x-space-id': sp.data.space.id });
  assert.equal(cab.status, 200); assert.equal(cab.data.children[0].nickname, 'Тұлпар'); assert.ok(Array.isArray(cab.data.homework));
  assert.equal((await t2.get('/api/space', { 'x-space-id': sp.data.space.id })).status, 404, 'чужой учитель не видит');
  assert.equal((await client().get('/api/space', { 'x-space-id': sp.data.space.id })).status, 401, 'без входа');
  assert.equal((await t.put('/api/space', { track: 'tales' }, { 'x-space-id': sp.data.space.id })).data.space.track, 'tales');
  // ключ по-прежнему работает
  assert.equal((await client().get('/api/space', { 'x-space-key': key })).status, 200);
  // удаление аккаунта: группа по ключу остаётся (отвязана), дети на месте
  const del = await t.del('/api/auth/account', { password: 'correct-horse-9' });
  assert.equal(del.status, 200, JSON.stringify(del.data));
  const after = await client().get('/api/space', { 'x-space-key': key });
  assert.equal(after.status, 200); assert.equal(after.data.children.length, 1);
});

test('флаг Google (GET /api/auth/config): есть ключи — true, нет хотя бы одного — false', async () => {
  const { configBody } = await import('../functions/api/auth/config.js');
  assert.deepEqual(configBody({ GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' }), { google: true });
  assert.deepEqual(configBody({ GOOGLE_CLIENT_ID: 'id' }), { google: false });
  assert.deepEqual(configBody({ GOOGLE_CLIENT_SECRET: 'secret' }), { google: false });
  assert.deepEqual(configBody({}), { google: false });
  const r = await client().get('/api/auth/config');   // тестовый сервер запущен с ключами Google
  assert.equal(r.status, 200); assert.deepEqual(r.data, { google: true });
});

