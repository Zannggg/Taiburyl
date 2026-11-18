// Дебюты (openings/index.json, scripts/build_openings.js): 26 дебютов (11 за белых, 15 за чёрных) в заданном порядке, уровень 1–3, линии — строки базы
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
  assert.equal(data.openings.length, 26);
  assert.equal(data.openings.filter((o) => o.side === 'w').length, 11);
  assert.equal(data.openings.filter((o) => o.side === 'b').length, 15);
  const src = fs.readFileSync(new URL('../openings.js', import.meta.url), 'utf8');
  const TX = new Function(`return ${src.slice(src.indexOf('const TX=') + 9, src.indexOf('\nconst KEY=') - 1)}`)();
  assert.equal(TX.ru.names.nimzo, 'Нимцоиндийская защита');
  const seen = new Set();
  for (const o of data.openings) {
    const spec = OPENINGS.find((x) => x.id === o.id);
    assert.match(o.id, /^[a-z]{2,16}$/); assert.ok([1, 2, 3].includes(o.lvl), `${o.id}: уровень`); assert.equal(o.lvl, spec.lvl);
    for (const L of ['kz', 'ru']) { assert.ok(TX[L].names[o.id], `${o.id}: название ${L}`); assert.ok(TX[L].ideas[o.id]?.length > 80, `${o.id}: идея ${L}`); }
    assert.equal(o.name, spec.name); assert.equal(o.side, spec.side); assert.match(o.eco, /^[A-E]\d\d$/);
    assert.equal(o.san.length, spec.plies); assert.equal(o.uci.length, o.san.length);
    const SHORT = ['london', 'scandi', 'twoknights', 'french'];   // london — длиннее в базе нет; остальные — старые линии, смена сбросила бы повторения
    assert.ok(o.san.length >= (SHORT.includes(o.id) ? 10 : 12), `${o.id}: линия не короче 6 полных ходов`);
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
