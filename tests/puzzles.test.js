// Наборы задач тренажёра (puzzles/*.json): все 39 наборов на месте (тема «Дебют» убрана в P4), решения легальны, маты заканчиваются матом,
// уровень соответствует рейтингу, задачи не повторяются, index.json совпадает с файлами. Бэкенд не нужен.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { THEMES, levelOf } from '../scripts/build_puzzles.js';

const dir = new URL('../puzzles/', import.meta.url);
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'));

test('наборы задач: состав и корректность', () => {
  const index = read('index.json');
  assert.equal(index.license, 'CC0');
  const keys = THEMES.flatMap((t) => [1, 2, 3].map((l) => `${t}-${l}`));
  assert.deepEqual(Object.keys(index.sets).sort(), keys.slice().sort());
  const seen = new Set();
  let total = 0;
  for (const key of keys) {
    const set = read(`${key}.json`);
    assert.equal(`${set.theme}-${set.level}`, key);
    assert.equal(set.puzzles.length, index.sets[key], key);
    assert.ok(set.puzzles.length >= 20, `${key}: мало задач`);
    for (const [id, fen, moves, rating] of set.puzzles) {
      total++;
      assert.match(id, /^[A-Za-z0-9]{1,16}$/);
      assert.ok(!seen.has(id), `повтор ${id}`); seen.add(id);
      assert.equal(levelOf(rating), set.level, `${key} ${id}: рейтинг ${rating}`);
      const mv = moves.split(' ');
      assert.ok(mv.length >= 2 && mv.length % 2 === 0 && mv.length <= 8, `${key} ${id}: число ходов`);
      const g = new Chess(fen);
      for (const u of mv) g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); // нелегальный ход бросит исключение
      if (/^mateIn|^backRankMate$/.test(set.theme)) assert.ok(g.isCheckmate(), `${key} ${id}: решение не заканчивается матом`);
      if (set.theme === 'mateIn1') assert.equal(mv.length, 2);
    }
  }
  assert.ok(total >= 2500 && total <= 3500, `всего задач: ${total}`);
});
