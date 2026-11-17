// Роль «Өзім үшін / Для себя» (миграция 0007): регистрация, «свой профиль» для прогресса, отчёты теста и итоги задач по сессии,
// прогресс виден с другого устройства, «свой профиль» не ребёнок, смена роли без потери прогресса, запрет учителю с группами,
// удаление аккаунта удаляет весь прогресс.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { startServer, stopServer, client, register, PASSWORD, ROOT, STATE } from './helpers.js';

before(startServer);
after(stopServer);
const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--json', '--command', q],
  { cwd: ROOT, encoding: 'utf8' }).replace(/^[^[]*/, ''))[0].results;

test('регистрация «для себя»: роль self, «свой профиль», прогресс и тесты синхронизируются между устройствами', async () => {
  const a = client();
  const { email, user } = await register(a, 'self');
  assert.equal(user.role, 'self');
  const me = (await a.get('/api/auth/me')).data.user;
  assert.equal(me.role, 'self'); assert.ok(me.self_child_id, 'есть «свой профиль»');
  assert.deepEqual((await a.get('/api/children')).data.children, [], '«свой профиль» не ребёнок');
  assert.equal((await a.post('/api/children', { nickname: 'Елік', avatar: 'at' })).data.error.code, 'PARENT_ONLY', 'детей у роли «для себя» нет');
  const sid = me.self_child_id;
  const put = await a.put('/api/progress', { child_id: sid, items: [{ aul_id: 'pz.fork-1', task_id: 'abc12', status: 'solved', stars: 3 }, { aul_id: 'op.italian', task_id: 'learned', status: 'solved', stars: 3 }] });
  assert.equal(put.status, 200, JSON.stringify(put.data));
  assert.equal((await a.post('/api/self/attempt', { items: [{ puzzle_id: 'abc12', theme: 'fork', level: 1, solved: true, errors: 0, hints: 0 }, { puzzle_id: 'x9', theme: 'pin', level: 1, solved: true, errors: 2, hints: 1 }] })).status, 200);
  assert.equal((await a.post('/api/self/assessment', { rating: 1200, solved: 7, total: 12, themes: { fork: 1, pin: 0 } })).status, 200);
  assert.equal((await a.post('/api/self/assessment', { rating: 50, solved: 7, total: 12, themes: { fork: 1 } })).data.error.code, 'BAD_REQUEST');
  // второе устройство: вход по почте — тот же прогресс
  const b = client();
  assert.equal((await b.post('/api/auth/login', { email, password: PASSWORD })).status, 200);
  const sid2 = (await b.get('/api/auth/me')).data.user.self_child_id; assert.equal(sid2, sid);
  const items = (await b.get('/api/progress?child_id=' + sid2)).data.items.map((i) => `${i.aul_id}/${i.task_id}`).sort();
  assert.deepEqual(items, ['op.italian/learned', 'pz.fork-1/abc12']);
  const mine = (await b.get('/api/self')).data;
  assert.equal(mine.child_id, sid); assert.equal(mine.assessments.length, 1); assert.deepEqual(mine.assessments[0].themes, { fork: 1, pin: 0 });
  assert.deepEqual(mine.themes.sort((x, y) => x.theme.localeCompare(y.theme)), [{ theme: 'fork', n: 1, clean: 1 }, { theme: 'pin', n: 1, clean: 0 }]);
  // чужой не видит
  const other = client(); await register(other, 'parent');
  assert.equal((await other.get('/api/progress?child_id=' + sid)).status, 404);
  assert.equal((await other.get('/api/self')).status, 404, 'у родителя «своего профиля» нет');
});

test('смена роли: «для себя» → учитель и обратно без потери прогресса; учитель с группами не меняет роль', async () => {
  const a = client(); await register(a, 'self');
  const sid = (await a.get('/api/auth/me')).data.user.self_child_id;
  await a.put('/api/progress', { child_id: sid, items: [{ aul_id: 'pz.pin-1', task_id: 'p1', status: 'solved', stars: 2 }] });
  let r = await a.put('/api/auth/role', { role: 'teacher' });
  assert.equal(r.status, 200); assert.equal(r.data.user.role, 'teacher');
  assert.equal((await a.post('/api/groups', { name: 'Клуб' })).status, 201, 'учитель создаёт группу');
  assert.equal((await a.put('/api/auth/role', { role: 'self' })).data.error.code, 'ROLE_HAS_GROUPS');
  const g = (await a.get('/api/groups')).data.groups[0];
  assert.equal((await a.del('/api/groups/' + g.id)).status, 200);
  r = await a.put('/api/auth/role', { role: 'self' });
  assert.equal(r.data.user.role, 'self');
  assert.equal((await a.get('/api/auth/me')).data.user.self_child_id, sid, 'тот же «свой профиль»');
  assert.deepEqual((await a.get('/api/progress?child_id=' + sid)).data.items.map((i) => i.task_id), ['p1'], 'прогресс на месте');
  assert.equal((await a.put('/api/auth/role', { role: 'parent' })).data.user.role, 'parent');
  assert.equal((await a.put('/api/auth/role', { role: 'king' })).data.error.code, 'INVALID_ROLE');
  const p = client(); await register(p, 'parent');
  r = await p.put('/api/auth/role', { role: 'self' });
  assert.equal(r.data.user.role, 'self'); assert.ok((await p.get('/api/auth/me')).data.user.self_child_id, 'родитель стал «для себя» — профиль создан');
});

test('удаление аккаунта «для себя» удаляет «свой профиль» с прогрессом, попытками и тестами', async () => {
  const a = client(); await register(a, 'self');
  const sid = (await a.get('/api/auth/me')).data.user.self_child_id;
  await a.put('/api/progress', { child_id: sid, items: [{ aul_id: 'pz.fork-1', task_id: 'z1', status: 'solved', stars: 3 }] });
  await a.post('/api/self/attempt', { items: [{ puzzle_id: 'z1', theme: 'fork', level: 1, solved: true, errors: 0, hints: 0 }] });
  await a.post('/api/self/assessment', { rating: 1000, solved: 5, total: 12, themes: { fork: 1 } });
  assert.equal((await a.del('/api/auth/account', { password: PASSWORD })).status, 200);
  for (const t of ['children WHERE id', 'progress WHERE child_id', 'puzzle_attempts WHERE child_id', 'assessments WHERE child_id'])
    assert.equal(sql(`SELECT COUNT(*) AS n FROM ${t} = '${sid}'`)[0].n, 0, t);
});
