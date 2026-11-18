// Тест «Талдау» (миграция 0006): отчёт ребёнка группы виден тренеру (уровень, темы, точность по темам у каждого ребёнка),
// хранится не больше 20 отчётов, проверка полей, чужой ребёнок, удаление ребёнка и группы убирает отчёты.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, stopServer, client } from './helpers.js';

before(startServer);
after(stopServer);

const withKey = (c, key) => ({ get: (p) => c.get(p, { 'x-space-key': key }), post: (p, b) => c.post(p, b, { 'x-space-key': key }), del: (p) => c.del(p, undefined, { 'x-space-key': key }) });
async function make(body) { const c = client(); const r = await c.post('/api/space', body); assert.equal(r.status, 201); return { key: r.data.key, space: r.data.space, api: withKey(c, r.data.key) }; }

test('отчёт теста: тренер видит уровень, темы и историю; 20 последних; проверка полей и прав', async () => {
  const g = await make({ type: 'group', name: 'Ойыншылар', track: 'puzzles' });
  const a = (await g.api.post('/api/space/children', { nickname: 'Тұлпар', avatar: 'at' })).data.child;
  const b = (await g.api.post('/api/space/children', { nickname: 'Аққу', avatar: 'tura' })).data.child;
  const dev = client();
  const j = await dev.post('/api/group/join', { code: g.space.join_code });
  const auth = { authorization: 'Bearer ' + j.data.token };
  const send = (body) => dev.post('/api/group/assessment', body, auth);
  const rep = { child_id: a.id, rating: 1240, solved: 8, total: 12, themes: { fork: 1, pin: 0, skewer: 0, mateIn1: 1 } };
  assert.equal((await send(rep)).status, 200);
  await dev.post('/api/group/attempt', { child_id: a.id, items: [{ puzzle_id: 'x1', theme: 'pin', level: 1, solved: true, errors: 1, hints: 0 }] }, auth);
  let cab = (await g.api.get('/api/space')).data;
  assert.equal(cab.assessments.length, 1);
  assert.deepEqual(cab.assessments[0], { ...cab.assessments[0], child_id: a.id, rating: 1240, solved: 8, total: 12, themes: { fork: 1, pin: 0, skewer: 0, mateIn1: 1 } });
  assert.deepEqual(cab.child_themes, [{ child_id: a.id, theme: 'pin', n: 1, clean: 0 }]);
  const bad = async (x) => (await send({ ...rep, ...x })).data.error.code;
  assert.equal(await bad({ rating: 50 }), 'BAD_REQUEST');
  assert.equal(await bad({ solved: 13 }), 'BAD_REQUEST', 'решено не больше, чем всего');
  assert.equal(await bad({ total: 0 }), 'BAD_REQUEST');
  assert.equal(await bad({ themes: { zugzwang: 1 } }), 'BAD_REQUEST');
  assert.equal(await bad({ themes: { fork: 2 } }), 'BAD_REQUEST');
  assert.equal(await bad({ themes: [] }), 'BAD_REQUEST');
  assert.equal((await dev.post('/api/group/assessment', rep)).data.error.code, 'GROUP_TOKEN_INVALID', 'без токена устройства нельзя');
  const other = await make({ type: 'group', name: 'Чужая', track: 'puzzles' });
  const stranger = (await other.api.post('/api/space/children', { nickname: 'Ертіс', avatar: 'at' })).data.child;
  assert.equal((await send({ ...rep, child_id: stranger.id })).status, 404, 'чужой ребёнок');
  for (let i = 0; i < 22; i++) assert.equal((await send({ ...rep, child_id: b.id, rating: 1000 + i })).status, 200);
  cab = (await g.api.get('/api/space')).data;
  const hb = cab.assessments.filter((x) => x.child_id === b.id);
  assert.equal(hb.length, 20, 'хранится 20 последних'); assert.equal(hb[0].rating, 1021, 'новые первыми');
  assert.equal((await g.api.del('/api/space/children/' + b.id)).status, 200);
  assert.equal((await g.api.get('/api/space')).data.assessments.filter((x) => x.child_id === b.id).length, 0, 'удаление ребёнка убирает отчёты');
  assert.equal((await g.api.del('/api/space')).status, 200);
  const tale = await make({ type: 'group', name: 'Бастаушылар' });
  assert.equal((await tale.api.get('/api/space')).data.assessments, undefined, 'в группе «сказок» отчётов нет');
});
