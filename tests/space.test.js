// Группы и семьи по ключу: создание, ключ, дети, вход устройства по коду, режим класса, лимиты, автоудаление.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { startServer, stopServer, client, STATE, ROOT } from './helpers.js';

before(startServer);
after(stopServer);

const sql = (q) => {
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--json', '--command', q], { cwd: ROOT, encoding: 'utf8' });
  return JSON.parse(out.replace(/^[^[]*/, ''))[0].results;
};
const KEY_RE = /^TAY-[2-9A-HJ-KM-NP-Z]{4}-[2-9A-HJ-KM-NP-Z]{4}-[2-9A-HJ-KM-NP-Z]{4}$/;
const withKey = (c, key) => ({
  get: (p) => c.get(p, { 'x-space-key': key }),
  post: (p, b) => c.post(p, b, { 'x-space-key': key }),
  put: (p, b) => c.put(p, b, { 'x-space-key': key }),
  del: (p) => c.del(p, undefined, { 'x-space-key': key }),
});
async function make(type = 'group', name = 'Шахмат клубы') {
  const c = client();
  const r = await c.post('/api/space', { type, name });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return { c, key: r.data.key, space: r.data.space, api: withKey(c, r.data.key) };
}

test('создание группы и семьи: ключ TAY-XXXX-XXXX-XXXX, код 6 знаков, в базе только хеш', async () => {
  const g = await make('group');
  assert.match(g.key, KEY_RE);
  assert.match(g.space.join_code, /^[2-9A-HJ-KM-NP-Z]{6}$/);
  assert.equal(g.space.type, 'group');
  const f = await make('family', 'Біздің отбасы');
  assert.equal(f.space.type, 'family');
  const row = sql(`SELECT key_hash, teacher_id, plan, plan_expires_at, last_active_at FROM groups WHERE id = '${g.space.id}'`)[0];
  assert.match(row.key_hash, /^[0-9a-f]{64}$/);
  assert.equal(row.teacher_id, null);
  assert.equal(row.plan, null);
  assert.ok(row.last_active_at > 0);
  assert.ok(!JSON.stringify(sql('SELECT * FROM groups')).includes(g.key.replace(/-/g, '')), 'ключ в базе в открытом виде');
});

test('создание: название обязательно, до 40 символов; тип только group или family', async () => {
  const c = client();
  assert.equal((await c.post('/api/space', { type: 'group', name: '   ' })).data.error.code, 'INVALID_GROUP_NAME');
  assert.equal((await c.post('/api/space', { type: 'group', name: 'я'.repeat(41) })).data.error.code, 'INVALID_GROUP_NAME');
  assert.equal((await c.post('/api/space', { type: 'teacher', name: 'x' })).data.error.code, 'BAD_REQUEST');
});

test('вход по ключу: верный (в любом написании), неверный, без ключа', async () => {
  const g = await make();
  const loose = g.key.toLowerCase().replace(/-/g, ' ');
  const r = await withKey(client(), loose).get('/api/space');
  assert.equal(r.status, 200);
  assert.equal(r.data.space.name, 'Шахмат клубы');
  assert.equal(r.data.max_children, 40);
  assert.deepEqual(r.data.children, []);
  const bad = await withKey(client(), 'TAY-2222-2222-2222').get('/api/space');
  assert.equal(bad.status, 404); assert.equal(bad.data.error.code, 'KEY_INVALID');
  assert.equal((await client().get('/api/space')).data.error.code, 'KEY_INVALID');
});

test('перебор ключей: после 10 неудач с одного IP блокируется даже верный ключ', async () => {
  const g = await make();
  const c = client({ ip: '10.9.9.9' });
  for (let i = 0; i < 10; i++) assert.equal((await withKey(c, `TAY-3333-3333-${'ABCDEFGHJK'[i]}222`).get('/api/space')).status, 404);
  const r = await withKey(c, g.key).get('/api/space');
  assert.equal(r.status, 429); assert.equal(r.data.error.code, 'RATE_LIMITED');
});

test('не больше 3 новых групп и семей в сутки с одного IP', async () => {
  const c = client({ ip: '10.8.8.8' });
  for (let i = 0; i < 3; i++) assert.equal((await c.post('/api/space', { type: i % 2 ? 'family' : 'group', name: 'N' + i })).status, 201);
  const r = await c.post('/api/space', { type: 'group', name: 'N4' });
  assert.equal(r.status, 429); assert.equal(r.data.error.code, 'CREATE_LIMIT');
});

test('дети: добавить, переименовать, удалить; лимит 10 в семье; чужая группа недоступна', async () => {
  const f = await make('family');
  for (let i = 0; i < 10; i++) assert.equal((await f.api.post('/api/space/children', { nickname: i ? `Елік ${i + 1}` : 'Елік', avatar: 'tulpar' })).status, 201);
  const over = await f.api.post('/api/space/children', { nickname: 'Боран 2', avatar: 'at' });
  assert.equal(over.status, 409); assert.equal(over.data.error.code, 'CHILD_LIMIT'); assert.equal(over.data.error.max, 10);
  const list = (await f.api.get('/api/space')).data.children;
  assert.equal(list.length, 10);
  const id = list[0].id;
  assert.equal((await f.api.put('/api/space/children/' + id, { nickname: 'Арлан', avatar: 'at' })).data.child.nickname, 'Арлан');
  assert.equal((await f.api.post('/api/space/children', { nickname: '', avatar: 'at' })).data.error.code, 'INVALID_NICKNAME');
  assert.equal((await f.api.post('/api/space/children', { nickname: 'Барыс 5', avatar: 'zzz' })).data.error.code, 'INVALID_AVATAR');
  const other = await make('group');
  assert.equal((await other.api.put('/api/space/children/' + id, { nickname: 'Бөрі' })).status, 404);
  assert.equal((await other.api.del('/api/space/children/' + id)).status, 404);
  assert.equal((await f.api.del('/api/space/children/' + id)).status, 200);
  assert.equal((await f.api.get('/api/space')).data.children.length, 9);
  const g = await make('group');
  assert.equal((await g.api.get('/api/space')).data.max_children, 40);
});

test('вход устройства по коду: группа и семья; место не пишется и не возвращается; прогресс и последний вход видны в кабинете', async () => {
  const g = await make('group');
  const kid = (await g.api.post('/api/space/children', { nickname: 'Аққу', avatar: 'samuryk' })).data.child;
  const dev = client();
  assert.equal((await dev.post('/api/group/join', { code: 'XXXXXX' })).data.error.code, 'GROUP_CODE_INVALID');
  const j = await dev.post('/api/group/join', { code: g.space.join_code.toLowerCase(), place: 'center' });   // старый клиент мог прислать place: сервер его игнорирует
  assert.equal(j.status, 200);
  assert.equal(j.data.group.type, 'group'); assert.ok(!('place' in j.data));
  assert.deepEqual(j.data.children.map((c) => c.nickname), ['Аққу']);
  assert.ok(j.data.expires_in >= 30 * 86400);
  const auth = { authorization: 'Bearer ' + j.data.token };
  assert.equal((await dev.post('/api/group/pick', { child_id: kid.id }, auth)).status, 200);
  const put = await dev.put('/api/group/progress', { child_id: kid.id, items: [{ aul_id: 'chess.board', task_id: 'lesson', status: 'solved', stars: 0 }] }, auth);
  assert.equal(put.status, 200);
  const cab = (await g.api.get('/api/space')).data.children[0];
  assert.equal(cab.auls_done, 1); assert.ok(!('last_place' in cab)); assert.ok(cab.last_seen_at > 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM children WHERE id = '${kid.id}' AND last_place IS NOT NULL`)[0].n, 0, 'место в базу не пишется');
  assert.equal(sql("SELECT COUNT(*) AS n FROM group_tokens WHERE place IS NOT NULL")[0].n, 0);

  const f = await make('family');
  await f.api.post('/api/space/children', { nickname: 'Аққу 2', avatar: 'at' });
  const jf = await client().post('/api/group/join', { code: f.space.join_code, place: 'center' });
  assert.ok(!('place' in jf.data));
  const me = await client().get('/api/group/me', { authorization: 'Bearer ' + jf.data.token });
  assert.equal(me.data.group.type, 'family'); assert.equal(me.data.children.length, 1);
  assert.equal((await client().get('/api/group/me', { authorization: 'Bearer nope' })).data.error.code, 'GROUP_TOKEN_INVALID');
});

test('выход устройства: токен удаляется на сервере', async () => {
  const g = await make('group');
  const j = (await client().post('/api/group/join', { code: g.space.join_code })).data;
  const auth = { authorization: 'Bearer ' + j.token };
  assert.equal((await client().get('/api/group/me', auth)).status, 200);
  assert.equal((await client().del('/api/group/me', undefined, auth)).status, 200);
  assert.equal((await client().get('/api/group/me', auth)).status, 401);
});

test('режим класса: аул отмечается для группы, звёздочки детям, у семьи нельзя', async () => {
  const g = await make('group');
  const kid = (await g.api.post('/api/space/children', { nickname: 'Шолпан', avatar: 'burkit' })).data.child;
  assert.equal((await g.api.post('/api/space/class/star', { child_id: kid.id, aul_id: 'chess.board' })).status, 200);
  assert.equal((await g.api.post('/api/space/class/star', { child_id: kid.id, aul_id: 'chess.board' })).status, 200);
  assert.equal((await g.api.post('/api/space/class/star', { child_id: 'нет', aul_id: 'chess.board' })).status, 404);
  const done = await g.api.post('/api/space/class/done', { aul_id: 'chess.board' });
  assert.deepEqual(done.data.class_auls, ['chess.board']);
  assert.deepEqual((await g.api.post('/api/space/class/done', { aul_id: 'chess.board' })).data.class_auls, ['chess.board']); // повтор безопасен
  const cab = (await g.api.get('/api/space')).data;
  assert.equal(cab.children[0].stars, 2); assert.deepEqual(cab.class_auls, ['chess.board']);
  const j = (await client().post('/api/group/join', { code: g.space.join_code })).data;
  assert.deepEqual(j.class_auls, ['chess.board']);
  const f = await make('family');
  assert.equal((await f.api.post('/api/space/class/done', { aul_id: 'chess.board' })).data.error.code, 'GROUP_ONLY');
});

test('новый код для детей: старый перестаёт работать', async () => {
  const g = await make('group');
  const old = g.space.join_code;
  const r = await g.api.post('/api/space/code', {});
  assert.match(r.data.join_code, /^[2-9A-HJ-KM-NP-Z]{6}$/); assert.notEqual(r.data.join_code, old);
  assert.equal((await client().post('/api/group/join', { code: old })).data.error.code, 'GROUP_CODE_INVALID');
  assert.equal((await client().post('/api/group/join', { code: r.data.join_code })).status, 200);
});

test('удаление группы: дети, прогресс, звёзды, токены удалены; переименование', async () => {
  const g = await make('group');
  assert.equal((await g.api.put('/api/space', { name: 'Новое имя' })).data.space.name, 'Новое имя');
  const kid = (await g.api.post('/api/space/children', { nickname: 'Қыран', avatar: 'pil' })).data.child;
  const j = (await client().post('/api/group/join', { code: g.space.join_code })).data;
  const auth = { authorization: 'Bearer ' + j.token };
  await client().put('/api/group/progress', { child_id: kid.id, items: [{ aul_id: 'chess.board', task_id: 'lesson', status: 'solved' }] }, auth);
  await g.api.post('/api/space/class/star', { child_id: kid.id, aul_id: 'chess.board' });
  await g.api.post('/api/space/class/done', { aul_id: 'chess.board' });
  assert.equal((await g.api.del('/api/space')).status, 200);
  for (const t of ['children', 'progress', 'class_stars', 'class_aul', 'group_tokens']) {
    assert.equal(sql(`SELECT COUNT(*) AS n FROM ${t} WHERE ${t === 'progress' ? `child_id = '${kid.id}'` : t === 'children' ? `id = '${kid.id}'` : t === 'group_tokens' || t === 'class_aul' || t === 'class_stars' ? `group_id = '${g.space.id}'` : '1=0'}`)[0].n, 0, t);
  }
  assert.equal((await g.api.get('/api/space')).data.error.code, 'KEY_INVALID');
});

test('автоудаление: группа без входов 60 дней удаляется при создании новой', async () => {
  const old = await make('group');
  const fresh = await make('family');
  sql(`UPDATE groups SET last_active_at = ${Math.floor(Date.now() / 1000) - 61 * 86400} WHERE id = '${old.space.id}'`);
  await make('group');
  assert.equal(sql(`SELECT COUNT(*) AS n FROM groups WHERE id = '${old.space.id}'`)[0].n, 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM groups WHERE id = '${fresh.space.id}'`)[0].n, 1);
});

test('в таблице rate_limits нет сырых IP: ключи — 64 hex', async () => {
  const keys = sql('SELECT key FROM rate_limits').map((r) => r.key);
  assert.ok(keys.length > 0);
  assert.ok(keys.every((k) => /^[0-9a-f]{64}$/.test(k)));
});

// SQL из scripts/space_admin.js (для D1 Console) на локальной базе: новый ключ, новый код, удаление, статистика.
import { writeFileSync } from 'node:fs';
const adminSql = (args) => execFileSync('node', ['scripts/space_admin.js', ...args], { cwd: ROOT, encoding: 'utf8' });
const apply = (text) => {
  const f = `${STATE}/admin.sql`;
  writeFileSync(f, text.split('\n').filter((l) => !/^\s*$/.test(l) && !/^[^A-Z\s-].*/.test(l) || /^(UPDATE|DELETE|SELECT)/.test(l)).filter((l) => /^(UPDATE|DELETE)/.test(l)).join('\n'));
  execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--file', f], { cwd: ROOT, stdio: 'pipe' });
};

test('скрипт space_admin: новый ключ, новый код, удаление и статистика (SQL для D1 Console)', async () => {
  const g = await make('group');
  await g.api.post('/api/space/children', { nickname: 'Сұңқар', avatar: 'at' });
  const out = adminSql(['new-key', '--code', g.space.join_code]);
  const newKey = /Новый ключ: (TAY-\S+)/.exec(out)[1];
  apply(out);
  assert.equal((await withKey(client(), g.key).get('/api/space')).data.error.code, 'KEY_INVALID');
  assert.equal((await withKey(client(), newKey).get('/api/space')).status, 200);
  const out2 = adminSql(['new-code', '--code', g.space.join_code]);
  const newCode = /Новый код для детей: (\S+)/.exec(out2)[1];
  apply(out2);
  assert.equal((await client().post('/api/group/join', { code: g.space.join_code })).data.error.code, 'GROUP_CODE_INVALID');
  assert.equal((await client().post('/api/group/join', { code: newCode })).status, 200);
  const stats = sql(adminSql(['stats']).replace(/^--.*\n/gm, '').trim().replace(/;$/, ''));
  assert.ok(stats.some((r) => r.type === 'group' && r.total >= 1 && r.active_7d >= 1 && r.active_30d >= 1));
  apply(adminSql(['delete', '--code', newCode]));
  assert.equal(sql(`SELECT COUNT(*) AS n FROM groups WHERE id = '${g.space.id}'`)[0].n, 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM children WHERE group_id = '${g.space.id}'`)[0].n, 0);
});
