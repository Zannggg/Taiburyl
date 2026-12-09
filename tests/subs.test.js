// v2: подписки (activateSubscription через админку), доступ к админке по ADMIN_USER_IDS (не по email), статистика, ники из списка,
// идемпотентное добавление детей (быстрые нажатия подряд не теряют и не дублируют детей).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { startServer, stopServer, client, register, uniqueEmail, makeAdmin, PASSWORD, ADMIN_EMAIL, ADMIN_ID, OLD_ADMIN_EMAIL, ROOT } from './helpers.js';
import { NICKS } from '../functions/_lib/validate.js';

before(startServer);
after(stopServer);

const day = (offset) => { const d = new Date(Date.now() + 5 * 3600e3 + offset * 86400e3); return d.toISOString().slice(0, 10); };

test('ники: список на сайте (nicks.js) и на сервере совпадает', () => {
  const src = readFileSync(join(ROOT, 'nicks.js'), 'utf8');
  const site = JSON.parse(/TB_NICKS=(\[[^\]]+\])/.exec(src)[1].replace(/'/g, '"'));
  assert.deepEqual(site, NICKS);
  assert.ok(NICKS.length >= 18 && NICKS.length <= 24);
});

test('ребёнок: ник из списка (с номером 2–99) без согласия, имя — только с согласием; повтор запроса не создаёт второго, 3 быстрых добавления — все на месте', async () => {
  const p = client();
  await register(p, 'parent');
  assert.equal((await p.post('/api/children', { nickname: 'Вася', avatar: 'at' })).data.error.code, 'NAME_CONSENT_REQUIRED', 'имя без согласия родителя');
  assert.equal((await p.post('/api/children', { nickname: 'Барыс 100', avatar: 'at' })).data.error.code, 'INVALID_NAME');
  assert.equal((await p.post('/api/children', { nickname: 'Барыс 1', avatar: 'at' })).data.error.code, 'INVALID_NAME');
  // двойное нажатие: тот же ник два раза одновременно → один ребёнок
  const [a, b] = await Promise.all([p.post('/api/children', { nickname: 'Барыс', avatar: 'at' }), p.post('/api/children', { nickname: 'Барыс', avatar: 'at' })]);
  assert.equal(a.data.child.id, b.data.child.id);
  // три разных ребёнка подряд без ожидания
  const r = await Promise.all(['Қыран', 'Тұлпар', 'Барыс 2'].map((nickname) => p.post('/api/children', { nickname, avatar: 'pil' })));
  assert.deepEqual(r.map((x) => x.status), [201, 201, 201]);
  const list = (await p.get('/api/children')).data.children.map((c) => c.nickname).sort();
  assert.deepEqual(list, ['Барыс', 'Барыс 2', 'Қыран', 'Тұлпар'].sort());
  // переименование: только из списка; аватар можно менять, не трогая ник
  const id = a.data.child.id;
  assert.equal((await p.put(`/api/children/${id}`, { nickname: 'Петя' })).data.error.code, 'NAME_CONSENT_REQUIRED');
  assert.equal((await p.put(`/api/children/${id}`, { nickname: 'Барыс', avatar: 'tura' })).data.child.avatar, 'tura');
});

test('админка: без входа и не из ADMIN_USER_IDS — 404', async () => {
  const anon = client();
  for (const u of ['/api/admin/me', '/api/admin/stats', '/api/admin/subscriptions', '/api/admin/accounts?email=adm']) assert.equal((await anon.get(u)).status, 404);
  const p = client();
  await register(p, 'parent');
  assert.equal((await p.get('/api/admin/stats')).status, 404);
  assert.equal((await p.post('/api/admin/subscriptions', { account_id: 'x', plan: 'personal', ends_at: day(30), amount_kzt: 1490 })).status, 404);
});

test('админка: email из старого ADMIN_EMAILS без id в ADMIN_USER_IDS — 404 на всех /api/admin/*', async () => {
  const c = client();
  const { user } = await register(c, 'teacher', OLD_ADMIN_EMAIL);
  assert.notEqual(user.id, ADMIN_ID);
  for (const u of ['/api/admin/me', '/api/admin/stats', '/api/admin/subscriptions', '/api/admin/accounts?email=old']) assert.equal((await c.get(u)).status, 404, u);
  assert.equal((await c.post('/api/admin/subscriptions', { account_id: user.id, plan: 'personal', ends_at: day(30), amount_kzt: 1490 })).status, 404);
  assert.equal((await c.del('/api/admin/subscriptions/x')).status, 404);
});

test('подписка: поиск по email, «Тарифті қосу», плашка за 3 дня, проверки полей, отмена, удаление аккаунта', async () => {
  const admin = client();
  await register(admin, 'teacher', ADMIN_EMAIL);
  assert.equal((await admin.get('/api/admin/me')).status, 404);   // email из ADMIN_EMAILS сам по себе прав не даёт
  makeAdmin(ADMIN_EMAIL);                                          // id аккаунта теперь в ADMIN_USER_IDS
  assert.equal((await admin.post('/api/auth/login', { email: ADMIN_EMAIL, password: PASSWORD })).status, 200);
  assert.equal((await admin.get('/api/admin/me')).data.admin.email, ADMIN_EMAIL);
  const u = client();
  const email = uniqueEmail('payer');
  const { user } = await register(u, 'self', email);
  let me = (await u.get('/api/auth/me')).data.user;
  assert.equal(me.subscription, null);
  assert.equal(me.access.paywall, false);           // PAYWALL_ENABLED не задан → всё открыто
  assert.ok(me.access.features.includes('puzzles_unlimited'));

  const found = (await admin.get('/api/admin/accounts?email=' + encodeURIComponent(email.slice(0, 8)))).data.accounts;
  assert.ok(found.some((a) => a.id === user.id && a.role === 'self'));

  const bad = (b) => admin.post('/api/admin/subscriptions', { account_id: user.id, plan: 'personal', ends_at: day(30), amount_kzt: 1490, ...b });
  assert.equal((await bad({ plan: 'gold' })).data.error.code, 'INVALID_PLAN');
  assert.equal((await bad({ ends_at: '2020-01-01' })).data.error.code, 'INVALID_DATE');
  assert.equal((await bad({ ends_at: 'завтра' })).data.error.code, 'INVALID_DATE');
  assert.equal((await bad({ amount_kzt: -5 })).data.error.code, 'INVALID_AMOUNT');
  assert.equal((await bad({ account_id: 'nope' })).status, 404);

  const r = await bad({ ends_at: day(2), amount_kzt: '490', note: 'Kaspi, чек в WhatsApp' });
  assert.equal(r.status, 201);
  assert.equal(r.data.subscription.created_by, ADMIN_EMAIL);
  assert.equal(r.data.subscription.amount_kzt, 490);
  me = (await u.get('/api/auth/me')).data.user;
  assert.equal(me.subscription.plan, 'personal');
  assert.equal(me.subscription.remind, true);       // осталось ≤ 3 дней — плашка
  assert.ok(me.subscription.days_left >= 2 && me.subscription.days_left <= 3);

  const list = (await admin.get('/api/admin/subscriptions')).data;
  assert.ok(list.active.some((s) => s.account_id === user.id));
  assert.ok(list.expiring.some((s) => s.account_id === user.id));
  assert.equal(list.founder.used, 1);
  assert.equal(list.founder.limit, 100);

  // продление: новый период поверх — плашки нет
  await bad({ ends_at: day(40), amount_kzt: 1490 });
  me = (await u.get('/api/auth/me')).data.user;
  assert.equal(me.subscription.remind, false);
  // отмена ошибочной записи
  const all = (await admin.get('/api/admin/accounts?email=' + encodeURIComponent(email))).data.accounts[0].subscriptions;
  for (const s of all) assert.equal((await admin.del('/api/admin/subscriptions/' + s.id)).status, 200);
  me = (await u.get('/api/auth/me')).data.user;
  assert.equal(me.subscription, null);

  // удаление аккаунта удаляет и подписки
  await bad({ ends_at: day(10), amount_kzt: 1490 });
  assert.equal((await u.del('/api/auth/account', { password: 'correct-horse-9' })).status, 200);
  assert.equal((await admin.get('/api/admin/accounts?email=' + encodeURIComponent(email))).data.accounts.length, 0);
});

test('статистика: регистрации по типам и дням (Алматы), активные, задачи, тесты, группы, подписки', async () => {
  const admin = client();
  // админ уже зарегистрирован в прошлом тесте этого файла; входим заново
  const login = await admin.post('/api/auth/login', { email: ADMIN_EMAIL, password: 'correct-horse-9' });
  assert.equal(login.status, 200);
  const before = (await admin.get('/api/admin/stats')).data;
  await register(client(), 'self');
  await register(client(), 'parent');
  const s = (await admin.get('/api/admin/stats')).data;
  assert.equal(s.timezone, 'Asia/Almaty (UTC+5)');
  assert.equal(s.registrations.today.self, before.registrations.today.self + 1);
  assert.equal(s.registrations.today.parent, before.registrations.today.parent + 1);
  assert.equal(s.registrations.by_day.length, 30);
  assert.equal(s.registrations.by_day.at(-1).total, s.registrations.today.total);
  for (const k of ['active_users', 'puzzles_solved', 'tests_taken', 'teacher_groups', 'homework', 'subscriptions']) assert.ok(s[k], k);
  assert.equal(typeof s.subscriptions.month_kzt, 'number');
});

test('/api/pay-info: онлайн-оплаты нет, номер не отдаётся; на /pricing нет инструкции перевода', async () => {
  const r = await client().get('/api/pay-info');
  assert.equal(r.status, 200);
  assert.deepEqual(r.data, { enabled: false });
  const src = readFileSync(join(ROOT, 'pages.js'), 'utf8') + readFileSync(join(ROOT, 'pricing.html'), 'utf8') + readFileSync(join(ROOT, 'landing.js'), 'utf8');
  assert.ok(!/kaspi/i.test(src));
  assert.ok(!src.includes('/api/pay-info'));
  assert.ok(src.includes('Сәлеметсіз бе, Тайбурыл тарифі қызықтырады'));
});
