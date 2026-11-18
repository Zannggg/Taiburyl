// Трек группы и домашние задания тренажёра задач (миграция 0004): трек при создании и в кабинете, задание видно ребёнку,
// попытки ребёнка (решено, ошибки, подсказки) видны в кабинете по заданию и по темам, лимиты и права.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, stopServer, client } from './helpers.js';

before(startServer);
after(stopServer);

const withKey = (c, key) => ({
  get: (p) => c.get(p, { 'x-space-key': key }),
  post: (p, b) => c.post(p, b, { 'x-space-key': key }),
  put: (p, b) => c.put(p, b, { 'x-space-key': key }),
  del: (p) => c.del(p, undefined, { 'x-space-key': key }),
});
async function make(body) {
  const c = client();
  const r = await c.post('/api/space', body);
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return { key: r.data.key, space: r.data.space, api: withKey(c, r.data.key) };
}
const now = () => Math.floor(Date.now() / 1000);
const IDS = (n, p = 'p') => Array.from({ length: n }, (_, i) => `${p}${i}`);

test('трек: по умолчанию «сказки», группа выбирает «задачи», у семьи трека нет; смена в кабинете', async () => {
  const t = await make({ type: 'group', name: 'Бастаушылар' });
  assert.equal(t.space.track, 'tales');
  const p = await make({ type: 'group', name: 'Ойыншылар', track: 'puzzles' });
  assert.equal(p.space.track, 'puzzles');
  assert.equal((await client().post('/api/space', { type: 'group', name: 'x', track: 'chess' })).data.error.code, 'BAD_REQUEST');
  const f = await make({ type: 'family', name: 'Отбасы', track: 'puzzles' });
  assert.equal(f.space.track, 'tales', 'семья всегда в треке «сказки»');
  assert.equal((await f.api.put('/api/space', { track: 'puzzles' })).data.error.code, 'GROUP_ONLY');
  const r = await t.api.put('/api/space', { track: 'puzzles' });
  assert.equal(r.status, 200); assert.equal(r.data.space.track, 'puzzles'); assert.equal(r.data.space.name, 'Бастаушылар');
  assert.equal((await t.api.get('/api/space')).data.space.track, 'puzzles');
  assert.equal((await t.api.put('/api/space', { name: 'Жаңа' })).data.space.track, 'puzzles', 'смена названия не трогает трек');
});

test('домашнее задание: создание, проверка полей, лимит 5 текущих, удаление', async () => {
  const g = await make({ type: 'group', name: 'Клуб', track: 'puzzles' });
  const due = now() + 7 * 86400;
  const ok = await g.api.post('/api/space/homework', { theme: 'fork', level: 1, puzzle_ids: IDS(5), due_at: due });
  assert.equal(ok.status, 201, JSON.stringify(ok.data));
  assert.deepEqual(ok.data.homework.puzzle_ids, IDS(5)); assert.equal(ok.data.homework.theme, 'fork');
  const bad = async (b) => (await g.api.post('/api/space/homework', { theme: 'fork', level: 1, puzzle_ids: IDS(5), due_at: due, ...b })).data.error.code;
  assert.equal(await bad({ theme: 'zugzwang' }), 'BAD_REQUEST');
  assert.equal(await bad({ level: 4 }), 'BAD_REQUEST');
  assert.equal(await bad({ puzzle_ids: IDS(7) }), 'BAD_REQUEST');
  assert.equal(await bad({ puzzle_ids: ['a', 'a', 'b', 'c', 'd'] }), 'BAD_REQUEST');
  assert.equal(await bad({ puzzle_ids: ['a b', 'x', 'y', 'z', 'w'] }), 'BAD_REQUEST');
  assert.equal(await bad({ due_at: now() + 200 * 86400 }), 'BAD_REQUEST');
  for (let i = 0; i < 4; i++) assert.equal((await g.api.post('/api/space/homework', { theme: 'pin', level: 2, puzzle_ids: IDS(10, 'q' + i), due_at: due })).status, 201);
  const lim = await g.api.post('/api/space/homework', { theme: 'pin', level: 2, puzzle_ids: IDS(15), due_at: due });
  assert.equal(lim.status, 409); assert.equal(lim.data.error.code, 'HW_LIMIT'); assert.equal(lim.data.error.max, 5);
  assert.equal((await g.api.del('/api/space/homework/' + ok.data.homework.id)).status, 200);
  assert.equal((await g.api.del('/api/space/homework/' + ok.data.homework.id)).status, 404);
  assert.equal((await g.api.post('/api/space/homework', { theme: 'pin', level: 2, puzzle_ids: IDS(15), due_at: due })).status, 201, 'после удаления можно снова');
  const other = await make({ type: 'group', name: 'Чужая' });
  const hw = (await g.api.get('/api/space')).data.homework[0];
  assert.equal((await other.api.del('/api/space/homework/' + hw.id)).status, 404, 'чужое задание не удаляется');
  const fam = await make({ type: 'family', name: 'Отбасы' });
  assert.equal((await fam.api.post('/api/space/homework', { theme: 'fork', level: 1, puzzle_ids: IDS(5), due_at: due })).data.error.code, 'GROUP_ONLY');
});

test('ребёнок видит задание; попытки (решено, ошибки, подсказки) видны в кабинете по заданию и по темам', async () => {
  const g = await make({ type: 'group', name: 'Ойыншылар', track: 'puzzles' });
  const a = (await g.api.post('/api/space/children', { nickname: 'Тұлпар', avatar: 'at' })).data.child;
  const b = (await g.api.post('/api/space/children', { nickname: 'Аққу', avatar: 'tura' })).data.child;
  const ids = IDS(5, 'h');
  const hw = (await g.api.post('/api/space/homework', { theme: 'fork', level: 1, puzzle_ids: ids, due_at: now() + 86400 })).data.homework;
  const dev = client();
  const j = await dev.post('/api/group/join', { code: g.space.join_code });
  assert.equal(j.data.group.track, 'puzzles');
  assert.deepEqual(j.data.homework.map((h) => h.id), [hw.id]); assert.deepEqual(j.data.homework[0].puzzle_ids, ids);
  const auth = { authorization: 'Bearer ' + j.data.token };
  assert.deepEqual((await dev.get('/api/group/me', auth)).data.homework.map((h) => h.id), [hw.id]);
  const send = (child, items) => dev.post('/api/group/attempt', { child_id: child, items }, auth);
  const it = (id, solved, errors, hints, theme = 'fork') => ({ puzzle_id: id, theme, level: 1, solved, errors, hints });
  // Алихан: h0 с одной ошибкой (сначала неудача, потом решение), h1 чисто, h2 с подсказкой; повтор после решения ничего не меняет
  assert.equal((await send(a.id, [it('h0', false, 1, 0)])).status, 200);
  assert.equal((await send(a.id, [it('h0', true, 0, 0), it('h1', true, 0, 0), it('h2', true, 0, 2)])).status, 200);
  assert.equal((await send(a.id, [it('h1', true, 5, 5)])).status, 200);
  // Дана: одна нерешённая с ошибками; задача вне задания на другую тему
  assert.equal((await send(b.id, [it('h3', false, 2, 1), it('x9', true, 0, 0, 'pin')])).status, 200);
  const cab = (await g.api.get('/api/space')).data;
  const st = Object.fromEntries(cab.homework[0].stats.map((r) => [r.child_id, r]));
  assert.deepEqual({ ...st[a.id], child_id: 0 }, { child_id: 0, solved: 3, errors: 1, hints: 2, touched: 3 });
  assert.deepEqual({ ...st[b.id], child_id: 0 }, { child_id: 0, solved: 0, errors: 2, hints: 1, touched: 1 });
  const th = Object.fromEntries(cab.themes.map((r) => [r.theme, r]));
  assert.deepEqual(th.fork, { theme: 'fork', n: 4, clean: 2 }, 'без ошибок решены h1 и h2 (подсказки точность не снижают), h0 с ошибкой, h3 не решена');
  assert.deepEqual(th.pin, { theme: 'pin', n: 1, clean: 1 });
  // проверки полей и прав
  assert.equal((await send(a.id, [it('h0', true, 100, 0)])).data.error.code, 'BAD_REQUEST');
  assert.equal((await send(a.id, [{ ...it('h0', true, 0, 0), theme: 'zz' }])).data.error.code, 'BAD_REQUEST');
  assert.equal((await send(a.id, [])).data.error.code, 'BAD_REQUEST');
  const other = await make({ type: 'group', name: 'Чужая', track: 'puzzles' });
  const stranger = (await other.api.post('/api/space/children', { nickname: 'Барыс 3', avatar: 'pil' })).data.child;
  assert.equal((await send(stranger.id, [it('h0', true, 0, 0)])).status, 404, 'ребёнок чужой группы');
  assert.equal((await dev.post('/api/group/attempt', { child_id: a.id, items: [it('h0', true, 0, 0)] })).data.error.code, 'GROUP_TOKEN_INVALID');
  // удаление ребёнка и группы убирает попытки и задания
  assert.equal((await g.api.del('/api/space/children/' + b.id)).status, 200);
  assert.equal((await g.api.get('/api/space')).data.themes.find((r) => r.theme === 'pin'), undefined);
  assert.equal((await g.api.del('/api/space')).status, 200);
});

test('группа «сказки»: заданий у ребёнка нет, кабинет без блока заданий', async () => {
  const g = await make({ type: 'group', name: 'Бастаушылар' });
  const j = await client().post('/api/group/join', { code: g.space.join_code });
  assert.equal(j.data.group.track, 'tales'); assert.deepEqual(j.data.homework, []);
  const cab = (await g.api.get('/api/space')).data;
  assert.equal(cab.homework, undefined); assert.equal(cab.themes, undefined);
});
