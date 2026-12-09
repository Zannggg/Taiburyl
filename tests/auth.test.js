import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { startServer, stopServer, client, register, uniqueEmail, PASSWORD, STATE, ROOT } from './helpers.js';

before(startServer);
after(stopServer);

const reg = (c, extra = {}) => c.post('/api/auth/register', {
  email: uniqueEmail(), password: PASSWORD, role: 'parent', lang: 'ru', consent_version: '2026-01', adult_confirmed: true, ...extra,
});

test('регистрация parent и teacher, cookie с нужными флагами', async () => {
  const p = client();
  const r = await reg(p, { role: 'parent' });
  assert.equal(r.status, 201);
  assert.equal(r.data.user.role, 'parent');
  assert.match(r.setCookie, /HttpOnly/);
  assert.match(r.setCookie, /Secure/);
  assert.match(r.setCookie, /SameSite=Lax/);
  assert.match(r.setCookie, /Max-Age=2592000/);
  assert.equal(r.data.user.password_hash, undefined);
  const t = client();
  assert.equal((await reg(t, { role: 'teacher' })).data.user.role, 'teacher');
  const me = await p.get('/api/auth/me');
  assert.equal(me.status, 200);
  assert.equal(me.data.user.role, 'parent');
});

test('валидация регистрации', async () => {
  const c = client();
  assert.equal((await reg(c, { password: 'short' })).data.error.code, 'WEAK_PASSWORD');
  assert.equal((await reg(c, { email: 'not-an-email' })).data.error.code, 'INVALID_EMAIL');
  assert.equal((await reg(c, { adult_confirmed: false })).data.error.code, 'ADULT_REQUIRED');
  assert.equal((await reg(c, { role: 'child' })).data.error.code, 'INVALID_ROLE');
  assert.equal((await reg(c, { lang: 'en' })).data.error.code, 'INVALID_LANG');
  assert.equal((await reg(c, { consent_version: '' })).data.error.code, 'CONSENT_REQUIRED');
});

test('повторная регистрация → EMAIL_TAKEN (регистр не важен)', async () => {
  const email = uniqueEmail('dup');
  await register(client(), 'parent', email);
  const r = await reg(client(), { email: email.toUpperCase() });
  assert.equal(r.status, 409);
  assert.equal(r.data.error.code, 'EMAIL_TAKEN');
});

test('вход, неверный пароль, выход', async () => {
  const email = uniqueEmail('login');
  await register(client(), 'parent', email);
  const c = client();
  const bad = await c.post('/api/auth/login', { email, password: 'wrong-password' });
  assert.equal(bad.status, 401);
  assert.equal(bad.data.error.code, 'BAD_CREDENTIALS');
  assert.equal((await c.post('/api/auth/login', { email: 'nobody@example.com', password: PASSWORD })).data.error.code, 'BAD_CREDENTIALS');
  assert.equal((await c.get('/api/auth/me')).status, 401);
  const ok = await c.post('/api/auth/login', { email: email.toUpperCase(), password: PASSWORD });
  assert.equal(ok.status, 200);
  assert.equal((await c.get('/api/auth/me')).status, 200);
  assert.equal((await c.post('/api/auth/logout')).status, 200);
  assert.equal((await c.get('/api/auth/me')).status, 401);
});

test('сессия в базе хранится только как хеш токена', async () => {
  const c = client();
  await register(c);
  const token = c.jar.tb_session;
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--json',
    '--command', 'SELECT token_hash FROM sessions'], { cwd: ROOT, encoding: 'utf8' });
  assert.ok(token.length >= 43);
  assert.ok(!out.includes(token));
  assert.match(out, /[0-9a-f]{64}/);
});

test('rate limit входа по email и по IP', async () => {
  const email = uniqueEmail('rl');
  await register(client(), 'parent', email);
  const c = client();
  let last;
  for (let i = 0; i < 11; i++) last = await c.post('/api/auth/login', { email, password: 'wrong-password' });
  assert.equal(last.status, 429);
  assert.equal(last.data.error.code, 'RATE_LIMITED');
  assert.ok(last.headers.get('retry-after'));
  // правильный пароль тоже блокируется, пока окно не истечёт
  assert.equal((await client().post('/api/auth/login', { email, password: PASSWORD })).status, 429);
});

test('rate limit регистрации по IP', async () => {
  const c = client();
  let last;
  for (let i = 0; i < 11; i++) last = await reg(c);
  assert.equal(last.status, 429);
  assert.equal(last.data.error.code, 'RATE_LIMITED');
});

test('смена пароля требует текущий; остальные сессии закрываются', async () => {
  const email = uniqueEmail('cp');
  const a = client();
  await register(a, 'parent', email);
  const b = client();
  await b.post('/api/auth/login', { email, password: PASSWORD });
  assert.equal((await a.post('/api/auth/change-password', { current_password: 'nope-nope-1', new_password: 'new-password-1' })).data.error.code, 'WRONG_PASSWORD');
  assert.equal((await a.post('/api/auth/change-password', { current_password: PASSWORD, new_password: 'short' })).data.error.code, 'WEAK_PASSWORD');
  assert.equal((await a.post('/api/auth/change-password', { current_password: PASSWORD, new_password: 'new-password-1' })).status, 200);
  assert.equal((await a.get('/api/auth/me')).status, 200);
  assert.equal((await b.get('/api/auth/me')).status, 401);
  const c = client();
  assert.equal((await c.post('/api/auth/login', { email, password: PASSWORD })).status, 401);
  assert.equal((await c.post('/api/auth/login', { email, password: 'new-password-1' })).status, 200);
});

test('CSRF: чужой Origin отклоняется, не-JSON отклоняется', async () => {
  const c = client();
  const r = await c.post('/api/auth/login', { email: 'a@b.co', password: 'x' }, { origin: 'https://evil.example' });
  assert.equal(r.status, 403);
  assert.equal(r.data.error.code, 'BAD_ORIGIN');
  const res = await fetch('http://127.0.0.1:8799/api/auth/login', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' });
  assert.equal(res.status, 415);
});

test('ребёнок: создание, лимиты, валидация', async () => {
  const p = client();
  await register(p, 'parent');
  assert.equal((await p.post('/api/children', { nickname: 'Алтай', avatar: 'robot' })).data.error.code, 'INVALID_AVATAR');
  assert.equal((await p.post('/api/children', { nickname: '', avatar: 'at' })).data.error.code, 'INVALID_NAME');
  assert.equal((await p.post('/api/children', { nickname: 'Барыс 4'.repeat(21), avatar: 'at' })).data.error.code, 'INVALID_NAME');
  const r = await p.post('/api/children', { nickname: 'Алтай', avatar: 'tulpar', name: 'Иван', age: 6 });
  assert.equal(r.status, 201);
  assert.deepEqual(Object.keys(r.data.child).sort(), ['avatar', 'created_at', 'group_id', 'id', 'nickname', 'owned']);
  for (let i = 1; i < 10; i++) assert.equal((await p.post('/api/children', { nickname: `Барыс ${i + 2}`, avatar: 'at' })).status, 201);
  const over = await p.post('/api/children', { nickname: 'Боран', avatar: 'at' });
  assert.equal(over.status, 409);
  assert.equal(over.data.error.code, 'CHILD_LIMIT');
  assert.equal((await p.get('/api/children')).data.children.length, 10);
  const id = r.data.child.id;
  assert.equal((await p.put(`/api/children/${id}`, { nickname: 'Тарлан', avatar: 'pil' })).data.child.nickname, 'Тарлан');
  assert.equal((await p.del(`/api/children/${id}`)).status, 200);
  assert.equal((await p.get(`/api/children/${id}`)).status, 404);
});

test('чужой пользователь не видит и не меняет ребёнка и его прогресс', async () => {
  const a = client(), b = client();
  await register(a, 'parent'); await register(b, 'parent');
  const { child } = (await a.post('/api/children', { nickname: 'Бүркіт', avatar: 'at' })).data;
  assert.equal((await b.get(`/api/children/${child.id}`)).status, 404);
  assert.equal((await b.put(`/api/children/${child.id}`, { nickname: 'Түлкі' })).status, 404);
  assert.equal((await b.del(`/api/children/${child.id}`)).status, 404);
  assert.deepEqual((await b.get('/api/children')).data.children, []);
  const items = [{ aul_id: 'a1', task_id: 't1', status: 'solved', stars: 3 }];
  assert.equal((await b.put('/api/progress', { child_id: child.id, items })).status, 404);
  assert.equal((await b.get(`/api/progress?child_id=${child.id}`)).status, 404);
  assert.equal((await client().get('/api/children')).status, 401);
});

test('группы: только teacher и только свои', async () => {
  const p = client(), t = client(), t2 = client();
  await register(p, 'parent'); await register(t, 'teacher'); await register(t2, 'teacher');
  assert.equal((await p.post('/api/groups', { name: 'X' })).data.error.code, 'TEACHER_ONLY');
  assert.deepEqual((await p.get('/api/groups')).data.groups, [], 'у родителя список семей, привязанных по ключу (P5), пока пуст');
  const g = await t.post('/api/groups', { name: '1-А класс' });
  assert.equal(g.status, 201);
  assert.match(g.data.group.join_code, /^[2-9A-HJKMNP-Z]{6}$/);
  assert.equal((await t.post('/api/groups', { name: 'x'.repeat(41) })).data.error.code, 'INVALID_GROUP_NAME');
  const id = g.data.group.id;
  assert.equal((await t2.get(`/api/groups/${id}`)).status, 404);
  assert.equal((await t2.put(`/api/groups/${id}`, { name: 'чужая' })).status, 404);
  assert.equal((await t2.del(`/api/groups/${id}`)).status, 404);
  assert.equal((await t.put(`/api/groups/${id}`, { name: 'Новое имя' })).data.group.name, 'Новое имя');
  const regen = await t.put(`/api/groups/${id}`, { regenerate_code: true });
  assert.notEqual(regen.data.group.join_code, g.data.group.join_code);
  assert.equal((await t.get('/api/groups')).data.groups.length, 1);
});

test('преподаватель видит детей групп (свои и подключённых родителей), но не меняет чужих', async () => {
  const t = client(), p = client();
  await register(t, 'teacher'); await register(p, 'parent');
  const g = (await t.post('/api/groups', { name: 'Кружок' })).data.group;
  const own = (await t.post('/api/children', { nickname: 'Құлан', avatar: 'at', group_id: g.id })).data.child;
  const theirs = (await p.post('/api/children', { nickname: 'Бөрі', avatar: 'tura' })).data.child;
  assert.equal((await t.get(`/api/children/${theirs.id}`)).status, 404); // пока не в группе
  const att = await p.put(`/api/children/${theirs.id}`, { join_code: g.join_code.toLowerCase() });
  assert.equal(att.data.child.group_id, g.id);
  assert.equal((await p.put(`/api/children/${theirs.id}`, { join_code: 'ZZZZZZ' })).data.error.code, 'GROUP_CODE_INVALID');
  const list = (await t.get('/api/children')).data.children;
  assert.deepEqual(list.map((c) => c.nickname).sort(), ['Бөрі', 'Құлан']);
  assert.equal(list.find((c) => c.nickname === 'Бөрі').owned, false);
  assert.equal((await t.put(`/api/children/${theirs.id}`, { nickname: 'Барыс 4' })).status, 404);
  assert.equal((await t.del(`/api/children/${theirs.id}`)).status, 404);
  // преподаватель может писать и читать прогресс детей своих групп
  const items = [{ aul_id: 'a1', task_id: 't1', status: 'started' }];
  assert.equal((await t.put('/api/progress', { child_id: theirs.id, items })).status, 200);
  assert.equal((await p.get(`/api/progress?child_id=${theirs.id}`)).data.items.length, 1);
  // чужой group_id указать нельзя
  const t2 = client(); await register(t2, 'teacher');
  assert.equal((await t2.post('/api/children', { nickname: 'Барыс 6', avatar: 'at', group_id: g.id })).status, 404);
  // лимит преподавателя — 40
  for (let i = 0; i < 39; i++) assert.equal((await t.post('/api/children', { nickname: `Құлан ${i + 2}`, avatar: 'at', group_id: g.id })).status, 201);
  assert.equal((await t.post('/api/children', { nickname: 'Самал 41', avatar: 'at' })).data.error.code, 'CHILD_LIMIT');
  assert.ok(own.id);
});

test('join группы по коду и прогресс по токену группы', async () => {
  const t = client();
  await register(t, 'teacher');
  const g = (await t.post('/api/groups', { name: 'Центр' })).data.group;
  const a = (await t.post('/api/children', { nickname: 'Арлан', avatar: 'at', group_id: g.id })).data.child;
  const outsider = (await t.post('/api/children', { nickname: 'Барыс', avatar: 'at' })).data.child;
  const other = client(); await register(other, 'parent');
  const foreign = (await other.post('/api/children', { nickname: 'Бөрі', avatar: 'at' })).data.child;

  const kid = client();
  assert.equal((await kid.post('/api/group/join', { code: 'AAAAAA' })).data.error.code, 'GROUP_CODE_INVALID');
  assert.equal((await kid.get('/api/children')).status, 401);
  const join = await kid.post('/api/group/join', { code: g.join_code.toLowerCase() });
  assert.equal(join.status, 200);
  assert.equal(join.data.expires_in, 14400);
  assert.deepEqual(join.data.children, [{ id: a.id, nickname: 'Арлан', avatar: 'at' }]);
  assert.ok(join.data.token.length >= 43);

  const auth = { authorization: `Bearer ${join.data.token}` };
  const items = [{ aul_id: 'a1', task_id: 't1', status: 'solved', stars: 2, tumar_id: 'tm1' }];
  assert.equal((await kid.put('/api/group/progress', { child_id: a.id, items }, auth)).status, 200);
  assert.equal((await kid.put('/api/group/progress', { child_id: outsider.id, items }, auth)).status, 404);
  assert.equal((await kid.put('/api/group/progress', { child_id: foreign.id, items }, auth)).status, 404);
  assert.equal((await kid.put('/api/group/progress', { child_id: a.id, items })).data.error.code, 'GROUP_TOKEN_INVALID');
  assert.equal((await kid.put('/api/group/progress', { child_id: a.id, items }, { authorization: 'Bearer wrong' })).status, 401);
  assert.equal((await kid.get(`/api/group/progress?child_id=${a.id}`, auth)).data.items[0].stars, 2);
  // преподаватель видит записанное
  assert.equal((await t.get(`/api/progress?child_id=${a.id}`)).data.items[0].status, 'solved');
  // после смены кода новый вход по старому невозможен
  await t.put(`/api/groups/${g.id}`, { regenerate_code: true });
  assert.equal((await client().post('/api/group/join', { code: g.join_code })).status, 404);
});

test('rate limit входа в группу по IP', async () => {
  const kid = client();
  let last;
  for (let i = 0; i < 61; i++) last = await kid.post('/api/group/join', { code: 'AAAAAA' });
  assert.equal(last.status, 429);
  assert.equal(last.data.error.code, 'RATE_LIMITED');
});

test('прогресс: пачка, слияние без отката, валидация', async () => {
  const p = client();
  await register(p, 'parent');
  const child = (await p.post('/api/children', { nickname: 'Барыс 3', avatar: 'at' })).data.child;
  const put = (items) => p.put('/api/progress', { child_id: child.id, items });
  const batch = [
    { aul_id: 'aul1', task_id: 't1', status: 'solved', stars: 3, tumar_id: 'tm1' },
    { aul_id: 'aul1', task_id: 't2', status: 'started' },
  ];
  assert.equal((await put(batch)).data.saved, 2);
  // откат solved → started и уменьшение звёзд не проходят
  await put([{ aul_id: 'aul1', task_id: 't1', status: 'started', stars: 1 }, { aul_id: 'aul1', task_id: 't2', status: 'solved', stars: 2 }]);
  const items = (await p.get(`/api/progress?child_id=${child.id}`)).data.items;
  assert.equal(items.length, 2);
  const t1 = items.find((i) => i.task_id === 't1'), t2 = items.find((i) => i.task_id === 't2');
  assert.deepEqual([t1.status, t1.stars, t1.tumar_id], ['solved', 3, 'tm1']);
  assert.deepEqual([t2.status, t2.stars], ['solved', 2]);
  assert.equal((await put([{ aul_id: 'a', task_id: 'b', status: 'solved', stars: 4 }])).status, 400);
  assert.equal((await put([{ aul_id: 'a b', task_id: 'b', status: 'solved' }])).status, 400);
  assert.equal((await put([{ aul_id: 'a', task_id: 'b', status: 'won' }])).status, 400);
  assert.equal((await put([])).status, 400);
  const big = Array.from({ length: 501 }, (_, i) => ({ aul_id: 'a', task_id: `t${i}`, status: 'started' }));
  assert.equal((await put(big)).status, 400);
  const ok500 = Array.from({ length: 500 }, (_, i) => ({ aul_id: 'big', task_id: `t${i}`, status: 'started' }));
  assert.equal((await put(ok500)).status, 200);
  assert.equal((await p.get('/api/progress')).data.items.length, 502);
});

test('коды доступа: успех, повтор → отказ, чужой код, лимит попыток', async () => {
  const gen = (plan, count) => execFileSync('node', ['scripts/generate_codes.js', '--plan', plan, '--count', String(count), '--local',
    '--persist-to', STATE, '--out', `${STATE}/codes_${plan}.csv`], { cwd: ROOT, stdio: 'pipe' });
  gen('family_month', 2); gen('family_lifetime', 1);
  const codes = (plan) => readFileSync(`${STATE}/codes_${plan}.csv`, 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')[0]);
  const [m1] = codes('family_month'), [life] = codes('family_lifetime');

  const u = client(), other = client();
  await register(u, 'parent'); await register(other, 'parent');
  assert.equal((await client().post('/api/access/redeem', { code: m1 })).status, 401);
  assert.equal((await u.get('/api/access/me')).data.full_access, false);
  assert.equal((await u.post('/api/access/redeem', { code: 'NOPE-NOPE-NOPE' })).data.error.code, 'CODE_INVALID');

  const now = Math.floor(Date.now() / 1000);
  const r = await u.post('/api/access/redeem', { code: m1.toLowerCase().replace(/-/g, ' ') });
  assert.equal(r.status, 200);
  assert.equal(r.data.plan, 'family_month');
  assert.ok(Math.abs(r.data.expires_at - (now + 30 * 86400)) < 60);
  const again = await u.post('/api/access/redeem', { code: m1 });
  assert.equal(again.status, 409);
  assert.equal(again.data.error.code, 'CODE_USED');
  assert.equal((await other.post('/api/access/redeem', { code: m1 })).data.error.code, 'CODE_USED');

  assert.equal((await u.post('/api/access/redeem', { code: life })).data.plan, 'family_lifetime');
  const me = (await u.get('/api/access/me')).data;
  assert.equal(me.full_access, true);
  assert.deepEqual(me.active.map((a) => a.plan), ['family_month', 'family_lifetime']);
  assert.equal(me.active[1].expires_at, null);
  assert.equal((await other.get('/api/access/me')).data.full_access, false);

  // всего 10 попыток в час (3 уже потрачено у u, плюс 7 → 11-я блокируется)
  let last;
  for (let i = 0; i < 8; i++) last = await u.post('/api/access/redeem', { code: 'WRONGWRONGWR' });
  assert.equal(last.status, 429);
  assert.equal(last.data.error.code, 'RATE_LIMITED');
});

test('удаление аккаунта: пароль обязателен, каскад, дети из чужих групп отвязываются', async () => {
  const t = client(), p = client();
  const { email } = await register(t, 'teacher'); await register(p, 'parent');
  const g = (await t.post('/api/groups', { name: 'Удаляемая' })).data.group;
  const own = (await t.post('/api/children', { nickname: 'Құлан', avatar: 'at', group_id: g.id })).data.child;
  const guest = (await p.post('/api/children', { nickname: 'Темірқазық', avatar: 'tura', join_code: g.join_code })).data.child;
  await t.put('/api/progress', { child_id: own.id, items: [{ aul_id: 'a', task_id: 't', status: 'solved', stars: 1 }] });
  const kid = client();
  const { token } = (await kid.post('/api/group/join', { code: g.join_code })).data;
  // P5: ребёнок, добавленный в новом кабинете группы аккаунта (без родителя-владельца), с прогрессом и звездой класса
  const sid = { 'x-space-id': g.id };
  const solo = (await t.post('/api/space/children', { nickname: 'Арқар', avatar: 'at' }, sid)).data.child;
  assert.ok(solo && solo.id, 'ребёнок добавлен в кабинете группы аккаунта');
  await t.post('/api/space/class/star', { child_id: solo.id, aul_id: 'chess.board' }, sid);

  assert.equal((await t.del('/api/auth/account', { password: 'wrong-password' })).data.error.code, 'WRONG_PASSWORD');
  assert.equal((await t.get('/api/auth/me')).status, 200);
  assert.equal((await t.del('/api/auth/account', { password: PASSWORD })).status, 200);
  assert.equal((await t.get('/api/auth/me')).status, 401);
  assert.equal((await client().post('/api/auth/login', { email, password: PASSWORD })).status, 401);
  // группа исчезла, токен группы больше не работает, чужой ребёнок отвязан, но жив
  assert.equal((await client().post('/api/group/join', { code: g.join_code })).status, 404);
  assert.equal((await kid.put('/api/group/progress', { child_id: guest.id, items: [{ aul_id: 'a', task_id: 't', status: 'started' }] },
    { authorization: `Bearer ${token}` })).status, 401);
  const kept = (await p.get(`/api/children/${guest.id}`)).data.child;
  assert.equal(kept.group_id, null);

  // в базе не осталось следов
  const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--json',
    '--command', q], { cwd: ROOT, encoding: 'utf8' }).replace(/^[^[]*/, ''))[0].results;
  assert.equal(sql(`SELECT COUNT(*) AS n FROM children WHERE id = '${own.id}'`)[0].n, 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM progress WHERE child_id = '${own.id}'`)[0].n, 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM groups WHERE id = '${g.id}'`)[0].n, 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM users WHERE email = '${email}'`)[0].n, 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM children WHERE id = '${solo.id}'`)[0].n, 0, 'ребёнок группы аккаунта без владельца удалён вместе с группой');
  assert.equal(sql(`SELECT COUNT(*) AS n FROM class_stars WHERE group_id = '${g.id}'`)[0].n, 0);
});

test('удаление аккаунта родителя: дети и прогресс удалены, код остаётся сгоревшим', async () => {
  execFileSync('node', ['scripts/generate_codes.js', '--plan', 'center_month', '--count', '1', '--local', '--persist-to', STATE,
    '--out', `${STATE}/c.csv`], { cwd: ROOT, stdio: 'pipe' });
  const code = readFileSync(`${STATE}/c.csv`, 'utf8').trim().split('\n')[1].split(',')[0];
  const p = client();
  const { email } = await register(p, 'parent');
  const ch = (await p.post('/api/children', { nickname: 'Барыс 7', avatar: 'at' })).data.child;
  await p.put('/api/progress', { child_id: ch.id, items: [{ aul_id: 'a', task_id: 't', status: 'solved', stars: 1 }] });
  assert.equal((await p.post('/api/access/redeem', { code })).status, 200);
  assert.equal((await p.del('/api/auth/account', { password: PASSWORD })).status, 200);
  const q = client(); await register(q, 'parent');
  assert.equal((await q.post('/api/access/redeem', { code })).data.error.code, 'CODE_USED');
  assert.ok(email);
});

test('сброс пароля админом: временный пароль работает, сессии закрыты', async () => {
  const email = uniqueEmail('reset');
  const c = client();
  await register(c, 'parent', email);
  const out = execFileSync('node', ['scripts/reset_password.js', email, '--local', '--persist-to', STATE], { cwd: ROOT, encoding: 'utf8' });
  const temp = /:\s+([A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})/.exec(out)[1];
  assert.equal((await c.get('/api/auth/me')).status, 401);
  const d = client();
  assert.equal((await d.post('/api/auth/login', { email, password: PASSWORD })).status, 401);
  assert.equal((await d.post('/api/auth/login', { email, password: temp })).status, 200);
});

test('сброс пароля без Wrangler (--sql): SQL для D1 Console даёт рабочий временный пароль', async () => {
  const email = uniqueEmail('resetsql');
  const c = client();
  await register(c, 'parent', email);
  const out = execFileSync('node', ['scripts/reset_password.js', email, '--sql'], { cwd: ROOT, encoding: 'utf8' });
  const temp = /:\s+([A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})/.exec(out)[1];
  const sql = out.split('\n').filter((l) => /^(DELETE|UPDATE) /.test(l)).join('\n');
  assert.equal(sql.split('\n').length, 2);
  execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--command', sql], { cwd: ROOT, stdio: 'pipe' });
  assert.equal((await c.get('/api/auth/me')).status, 401);
  assert.equal((await client().post('/api/auth/login', { email, password: temp })).status, 200);
});

test('экспорт: все таблицы, данные на месте, детей без лишних полей', async () => {
  const c = client();
  const { email } = await register(c, 'parent');
  await c.post('/api/children', { nickname: 'Жұлдыз', avatar: 'burkit' });
  const file = `${STATE}/export.json`;
  execFileSync('node', ['scripts/export.js', '--local', '--persist-to', STATE, '--out', file], { cwd: ROOT, stdio: 'pipe' });
  const dump = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(dump.format, 'taiburyl-export');
  assert.deepEqual(Object.keys(dump.tables).sort(),
    ['access_codes', 'assessments', 'children', 'class_aul', 'class_stars', 'daily_solves', 'event_players', 'events', 'group_tokens', 'groups', 'homework', 'metric_days', 'name_consents', 'plans', 'player_stats', 'progress', 'puzzle_attempts', 'rate_limits', 'rating_points', 'rush_runs', 'sessions', 'src_stats', 'subscriptions', 'users']);
  const u = dump.tables.users.find((x) => x.email === email);
  assert.match(u.password_hash, /^pbkdf2-sha256\$\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  assert.deepEqual(Object.keys(dump.tables.children[0]).sort(), ['avatar', 'created_at', 'group_id', 'id', 'is_self', 'last_place', 'last_seen_at', 'nickname', 'owner_id']);
  assert.equal(u.self_learner, 0, 'признак роли «для себя» (0007) выгружается');
  assert.ok(dump.tables.children.some((x) => x.nickname === 'Жұлдыз'));
  assert.equal(dump.counts.users, dump.tables.users.length);
});

test('lazy rehash: хеш с меньшим числом итераций обновляется при входе', async () => {
  const email = uniqueEmail('rehash');
  await register(client(), 'parent', email);
  const { hashPassword } = await import('../functions/_lib/crypto.js');
  const old = await hashPassword(PASSWORD, 10000);
  const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--json', '--command', q],
    { cwd: ROOT, encoding: 'utf8' });
  sql(`UPDATE users SET password_hash = '${old}' WHERE email = '${email}'`);
  assert.equal((await client().post('/api/auth/login', { email, password: PASSWORD })).status, 200);
  const row = JSON.parse(sql(`SELECT password_hash FROM users WHERE email = '${email}'`).replace(/^[^[]*/, ''))[0].results[0];
  const iters = Number(row.password_hash.split('$')[1]);
  assert.ok(iters > 10000 && iters <= 100000, `итераций после входа: ${iters}`);
});

test('повторное согласие: POST /api/auth/consent меняет версию политики; без входа — 401; без галочек — 400', async () => {
  assert.equal((await client().post('/api/auth/consent', { consent_version: '2026-11-v6', adult_confirmed: true })).status, 401);
  const c = client();
  await register(c, 'parent');
  assert.equal((await c.get('/api/auth/me')).data.user.consent_version, '2026-01');
  assert.equal((await c.post('/api/auth/consent', { consent_version: '2026-11-v6' })).data.error.code, 'ADULT_REQUIRED');
  assert.equal((await c.post('/api/auth/consent', { adult_confirmed: true })).data.error.code, 'CONSENT_REQUIRED');
  const r = await c.post('/api/auth/consent', { consent_version: '2026-11-v6', adult_confirmed: true });
  assert.equal(r.status, 200);
  assert.equal(r.data.user.consent_version, '2026-11-v6');
  assert.equal((await c.get('/api/auth/me')).data.user.consent_version, '2026-11-v6');
});
