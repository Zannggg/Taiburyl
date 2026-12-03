// Логика шахматных часов (clock.js): время только из переданного now, добавка, пауза, флажок, недостаток материала, формат.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../clock.js', import.meta.url), 'utf8'), ctx);
const C = ctx.window.TBClock;
const empty = () => Array.from({ length: 8 }, () => Array(8).fill(null));
const board = (pcs) => { const b = empty(); pcs.forEach(([type, color], i) => { b[i >> 3][i & 7] = { type, color }; }); return b; };

test('контроли: готовые и своё', () => {
  assert.deepEqual([...C.PRESETS.map((p) => p[0])], ['1+0', '3+2', '5+0', '10+0', '15+10', '30+0']);
  assert.deepEqual([...C.spec('15+10')], [15, 10]);
  assert.equal(C.spec('none'), null);
  assert.deepEqual([...C.spec('c', 7, 3)], [7, 3]);
  for (const [m, i] of [[0, 0], [181, 0], [5, 61], [5, -1], [2.5, 0], ['x', 1]]) assert.equal(C.custom(m, i), null, `${m}+${i}`);
});

test('первый ход запускает часы соперника без добавки, дальше — списание и добавка', () => {
  const c = C.create(3, 2);
  assert.equal(c.run, null);
  assert.ok(C.press(c, 'w', 1000));
  assert.equal(c.left.w, 180000); assert.equal(c.run, 'b');
  assert.equal(C.left(c, 'b', 5000), 176000);
  assert.ok(C.press(c, 'b', 5000));
  assert.equal(c.left.b, 178000); assert.deepEqual([...c.log], [180000, 178000]);
  assert.equal(C.left(c, 'w', 5000 + 60000), 120000);
});

test('пауза останавливает время, продолжение — с нового now', () => {
  const c = C.create(1, 0); C.press(c, 'w', 0);
  C.pause(c, 10000); assert.ok(c.paused);
  assert.equal(C.left(c, 'b', 999999), 50000);
  assert.equal(C.check(c, 999999), null);
  assert.equal(C.press(c, 'b', 999999), false, 'на паузе ход не принимается');
  C.resume(c, 1000000); assert.equal(C.left(c, 'b', 1010000), 40000);
});

test('флажок: check и press после конца времени', () => {
  const c = C.create(1, 0); C.press(c, 'w', 0);
  assert.equal(C.check(c, 59999), null);
  assert.equal(C.check(c, 60000), 'b'); assert.equal(c.run, null); assert.equal(c.left.b, 0);
  const d = C.create(1, 5); C.press(d, 'w', 0);
  assert.equal(C.press(d, 'b', 61000), false); assert.equal(d.flag, 'b');
});

test('итог по времени: у соперника только король — ничья', () => {
  assert.deepEqual({ ...C.timeResult('w', board([['k', 'w'], ['p', 'w'], ['k', 'b']])) }, { loser: 'w', winner: null, draw: true });
  assert.deepEqual({ ...C.timeResult('w', board([['k', 'w'], ['k', 'b'], ['n', 'b']])) }, { loser: 'w', winner: 'b', draw: false });
  assert.deepEqual({ ...C.timeResult('b', board([['k', 'w'], ['q', 'w'], ['k', 'b']])) }, { loser: 'b', winner: 'w', draw: false });
});

test('формат: часы, минуты, десятые до 10 с', () => {
  assert.equal(C.fmt(30 * 60000), '30:00'); assert.equal(C.fmt(3600000 + 5000), '1:00:05');
  assert.equal(C.fmt(10000), '0:10'); assert.equal(C.fmt(9999), '0:09.9'); assert.equal(C.fmt(450), '0:00.4'); assert.equal(C.fmt(-5), '0:00.0');
  assert.ok(C.low(9999) && !C.low(10000));
});

test('стоп фиксирует остаток', () => {
  const c = C.create(5, 0); C.press(c, 'w', 0); C.stop(c, 30000);
  assert.equal(c.run, null); assert.equal(c.left.b, 270000); assert.equal(C.left(c, 'b', 1e9), 270000);
});
