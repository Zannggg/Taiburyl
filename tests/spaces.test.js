import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { startServer, stopServer, client, STATE, ROOT } from './helpers.js';

before(startServer);
after(stopServer);

const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--json',
  '--command', q], { cwd: ROOT, encoding: 'utf8' }).replace(/^[^[]*/, ''))[0].results;

const withKey = (key) => ({ 'x-tb-key': key });
async function create(c, type = 'group', name = 'Жұлдызшалар') {
  const r = await c.post('/api/space', { type, name });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data;
}
const solved = (aul) => [{ aul_id: `chess.${aul}`, task_id: 'lesson', status: 'solved', stars: 0 }];

test('создание группы и семьи: ключ TAY-XXXX-XXXX-XXXX, код из 6 знаков, в базе только хеш', async () => {
  const c = client();
  const g = await create(c, 'group');
  assert.match(g.key, /^TAY-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  assert.match(g.space.join_code, /^[2-9A-HJKMNP-Z]{6}$/);
  assert.equal(g.space.type, 'group');
  const f = await create(c, 'family', 'Наш дом');
  assert.equal(f.space.type, 'family');
  const rows = sql(`SELECT key_hash, teacher_id, plan, plan_expires_at FROM groups WHERE id = '${g.space.id}'`);
  assert.match(rows[0].key_hash, /^[0-9a-f]{64}$/);
  assert.equal(rows[0].teacher_id, null);
  assert.equal(rows[0].plan, null);
  assert.ok(!JSON.stringify(sql('SELECT * FROM groups')).includes(g.key.replace(/-/g, '').slice(3)));
});

test('создание: не больше 3 в сутки с одного IP, название до 40 знаков, тип только group|family', async () => {
  const c = client();
  await create(c); await create(c); await create(c);
  const r = await c.post('/api/space', { type: 'group', name: 'Ещё' });
  assert.equal(r.status, 429);
  assert.equal(r.data.error.code, 'RATE_LIMITED');
  const d = client();
  assert.equal((await d.post('/api/space', { type: 'group', name: 'x'.repeat(41) })).data.error.code, 'INVALID_GROUP_NAME');
  assert.equal((await d.post('/api/space', { type: 'teacher', name: 'ok' })).status, 400);
  assert.equal((await d.post('/api/space', { type: 'group', name: '' })).data.error.code, 'INVALID_GROUP_NAME');
});

test('вход по ключу: кабинет открывается, ключ без дефисов и в нижнем регистре тоже подходит', async () => {
  const c = client();
  const g = await create(c);
  const me = await client().get('/api/space', withKey(g.key));
  assert.equal(me.status, 200);
  assert.equal(me.data.space.name, 'Жұлдызшалар');
  assert.equal(me.data.space.join_code, g.space.join_code);
  assert.equal(me.data.max_children, 40);
  const loose = await client().get('/api/space', withKey(g.key.toLowerCase().replace(/-/g, ' ')));
  assert.equal(loose.status, 200);
  assert.equal((await client().get('/api/space')).status, 401);
});

test('неверный ключ: 401, после 10 попыток с одного IP — 429', async () => {
  const c = client();
  const bad = withKey('TAY-AAAA-AAAA-AAAA');
  for (let i = 0; i < 10; i++) assert.equal((await c.get('/api/space', bad)).data.error.code, 'KEY_INVALID');
  assert.equal((await c.get('/api/space', bad)).status, 429);
});

test('дети группы: добавить, переименовать, удалить; лимиты 40 и 10', async () => {
  const c = client();
  const g = await create(c);
  const h = withKey(g.key);
  const a = await c.post('/api/space/children', { nickname: 'Айдос', avatar: 'tulpar' }, h);
  assert.equal(a.status, 201);
  assert.equal((await c.put(`/api/space/children/${a.data.child.id}`, { nickname: 'Аян' }, h)).data.child.nickname, 'Аян');
  assert.equal((await c.post('/api/space/children', { nickname: '', avatar: 'tulpar' }, h)).data.error.code, 'INVALID_NICKNAME');
  assert.equal((await c.post('/api/space/children', { nickname: 'A', avatar: 'zzz' }, h)).data.error.code, 'INVALID_AVATAR');
  assert.equal((await c.del(`/api/space/children/${a.data.child.id}`, undefined, h)).status, 200);
  assert.equal((await c.get('/api/space', h)).data.children.length, 0);

  const fam = await create(client(), 'family', 'Үй');
  const fh = withKey(fam.key);
  const fc = client();
  for (let i = 0; i < 10; i++) assert.equal((await fc.post('/api/space/children', { nickname: `k${i}`, avatar: 'at' }, fh)).status, 201);
  const over = await fc.post('/api/space/children', { nickname: 'k10', avatar: 'at' }, fh);
  assert.equal(over.status, 409);
  assert.equal(over.data.error.code, 'CHILD_LIMIT');
  assert.equal(over.data.error.max, 10);
});

test('чужой ребёнок недоступен по чужому ключу', async () => {
  const g1 = await create(client()), g2 = await create(client());
  const c = client();
  const kid = (await c.post('/api/space/children', { nickname: 'A', avatar: 'at' }, withKey(g1.key))).data.child;
  assert.equal((await c.put(`/api/space/children/${kid.id}`, { nickname: 'B' }, withKey(g2.key))).status, 404);
  assert.equal((await c.del(`/api/space/children/${kid.id}`, undefined, withKey(g2.key))).status, 404);
});

test('вход ребёнка по коду: прогресс, «последний вход», кабинет считает аулы', async () => {
  const g = await create(client());
  const admin = client();
  const h = withKey(g.key);
  const kid = (await admin.post('/api/space/children', { nickname: 'Айдос', avatar: 'tulpar' }, h)).data.child;

  const dev = client();
  const join = await dev.post('/api/group/join', { code: g.space.join_code.toLowerCase() });
  assert.equal(join.status, 200);
  assert.equal(join.data.group.type, 'group');
  assert.deepEqual(join.data.children.map((x) => x.nickname), ['Айдос']);
  const auth = { authorization: `Bearer ${join.data.token}` };
  assert.equal((await dev.post('/api/group/seen', { child_id: kid.id }, auth)).status, 200);
  assert.equal((await dev.put('/api/group/progress', { child_id: kid.id, items: [...solved('rook'), ...solved('bishop')] }, auth)).status, 200);

  const cab = (await admin.get('/api/space', h)).data.children[0];
  assert.equal(cab.auls_done, 2);
  assert.ok(cab.last_seen_at > 0);
  assert.equal((await dev.post('/api/group/join', { code: 'ZZZZZZ' })).data.error.code, 'GROUP_CODE_INVALID');
});

test('режим класса: звёздочка ребёнку, аул отмечен для группы, виден детям при входе', async () => {
  const g = await create(client());
  const c = client();
  const h = withKey(g.key);
  const kid = (await c.post('/api/space/children', { nickname: 'Айдос', avatar: 'tulpar' }, h)).data.child;
  assert.equal((await c.post('/api/space/class/star', { child_id: kid.id, aul_id: 'chess.rook' }, h)).status, 200);
  assert.equal((await c.post('/api/space/class/star', { child_id: kid.id, aul_id: 'chess.rook' }, h)).status, 200);
  assert.equal((await c.post('/api/space/class/star', { child_id: 'nope', aul_id: 'chess.rook' }, h)).status, 404);
  const done = await c.post('/api/space/class/done', { aul_id: 'chess.rook' }, h);
  assert.deepEqual(done.data.class_auls, ['chess.rook']);
  await c.post('/api/space/class/done', { aul_id: 'chess.rook' }, h);
  const cab = (await c.get('/api/space', h)).data;
  assert.deepEqual(cab.class_auls, ['chess.rook']);
  assert.equal(cab.children[0].class_stars, 2);
  const join = await client().post('/api/group/join', { code: g.space.join_code });
  assert.deepEqual(join.data.class_auls, ['chess.rook']);
});

test('семья: режима класса нет, кабинет без class_auls', async () => {
  const f = await create(client(), 'family', 'Үй');
  const c = client();
  const h = withKey(f.key);
  assert.equal((await c.post('/api/space/class/done', { aul_id: 'chess.rook' }, h)).status, 403);
  const kid = (await c.post('/api/space/children', { nickname: 'A', avatar: 'at' }, h)).data.child;
  assert.equal((await c.post('/api/space/class/star', { child_id: kid.id, aul_id: 'chess.rook' }, h)).status, 403);
  assert.deepEqual((await c.get('/api/space', h)).data.class_auls, []);
  const join = await client().post('/api/group/join', { code: f.space.join_code });
  assert.equal(join.data.group.type, 'family');
});

test('удаление группы убирает всё: детей, прогресс, звёзды, аулы класса', async () => {
  const g = await create(client());
  const c = client();
  const h = withKey(g.key);
  const kid = (await c.post('/api/space/children', { nickname: 'A', avatar: 'at' }, h)).data.child;
  const join = await client().post('/api/group/join', { code: g.space.join_code });
  await client().put('/api/group/progress', { child_id: kid.id, items: solved('rook') }, { authorization: `Bearer ${join.data.token}` });
  await c.post('/api/space/class/star', { child_id: kid.id, aul_id: 'chess.rook' }, h);
  await c.post('/api/space/class/done', { aul_id: 'chess.rook' }, h);
  assert.equal((await c.del('/api/space', undefined, h)).status, 200);
  assert.equal((await c.get('/api/space', h)).status, 401);
  for (const [t, col] of [['groups', 'id'], ['children', 'group_id'], ['class_auls', 'group_id'], ['group_tokens', 'group_id']]) {
    assert.equal(sql(`SELECT COUNT(*) AS n FROM ${t} WHERE ${col} = '${g.space.id}'`)[0].n, 0, t);
  }
  assert.equal(sql(`SELECT COUNT(*) AS n FROM progress WHERE child_id = '${kid.id}'`)[0].n, 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM class_stars WHERE child_id = '${kid.id}'`)[0].n, 0);
});

test('автоудаление: группа без входа дольше 60 дней исчезает при создании новой', async () => {
  const old = await create(client());
  const fresh = await create(client());
  const longAgo = Math.floor(Date.now() / 1000) - 61 * 86400;
  sql(`UPDATE groups SET last_active_at = ${longAgo} WHERE id = '${old.space.id}'`);
  await create(client());
  assert.equal(sql(`SELECT COUNT(*) AS n FROM groups WHERE id = '${old.space.id}'`)[0].n, 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM groups WHERE id = '${fresh.space.id}'`)[0].n, 1);
});

test('rate_limits не хранит IP в открытом виде', async () => {
  const c = client({ ip: '203.0.113.77' });
  await create(c);
  const dump = JSON.stringify(sql('SELECT * FROM rate_limits'));
  assert.ok(!dump.includes('203.0.113.77'));
});
