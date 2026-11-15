// Дебюты (openings/index.json, scripts/build_openings.js): 12 дебютов в заданном порядке, линии — строки базы
// lichess-org/chess-openings (легальны, uci совпадает с san), 6–10 задач Lichess на дебют, где решает сторона ребёнка.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { OPENINGS } from '../scripts/build_openings.js';

const data = JSON.parse(fs.readFileSync(new URL('../openings/index.json', import.meta.url), 'utf8'));

test('дебюты: состав, линии из базы, задачи', () => {
  assert.equal(data.license, 'CC0');
  assert.deepEqual(data.openings.map((o) => o.id), OPENINGS.map((o) => o.id));
  assert.equal(data.openings.length, 12);
  const seen = new Set();
  for (const o of data.openings) {
    const spec = OPENINGS.find((x) => x.id === o.id);
    assert.equal(o.name, spec.name); assert.equal(o.side, spec.side); assert.match(o.eco, /^[A-E]\d\d$/);
    assert.equal(o.san.length, spec.plies); assert.equal(o.uci.length, o.san.length);
    assert.ok(o.san.length >= 10, `${o.id}: линия не короче 5 ходов`);
    const g = new Chess();
    o.san.forEach((m, i) => { const mv = g.move(m); assert.equal(mv.from + mv.to + (mv.promotion || ''), o.uci[i], `${o.id} ход ${i + 1}`); });
    assert.ok(o.puzzles.length >= 5 && o.puzzles.length <= 10, `${o.id}: ${o.puzzles.length} задач`);
    for (const [id, fen, moves, rating] of o.puzzles) {
      assert.match(id, /^[A-Za-z0-9]{1,16}$/); assert.ok(!seen.has(o.id + id)); seen.add(o.id + id);
      assert.ok(rating < 1800);
      const solver = fen.split(' ')[1] === 'w' ? 'b' : 'w';
      assert.equal(solver, o.side, `${o.id} ${id}: решает сторона ребёнка`);
      const p = new Chess(fen); for (const u of moves.split(' ')) p.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    }
  }
});
