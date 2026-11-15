// Классические фигуры (vendor/cburnett-pieces.js): 12 рисунков, только безопасные теги SVG, атрибуты отделены пробелом.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('фигуры cburnett: 12 рисунков без поломанной разметки', () => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(new URL('../vendor/cburnett-pieces.js', import.meta.url), 'utf8'), ctx);
  const P = ctx.window.TB_CLASSIC_PIECES;
  assert.deepEqual(Object.keys(P).sort(), ['bB', 'bK', 'bN', 'bP', 'bQ', 'bR', 'wB', 'wK', 'wN', 'wP', 'wQ', 'wR']);
  const ok = new Set(['g', 'path', 'circle', 'rect', 'ellipse', 'polygon', 'polyline', 'line']);
  for (const [k, s] of Object.entries(P)) {
    const tags = [...s.matchAll(/<([a-zA-Z!][a-zA-Z0-9]*)/g)].map((m) => m[1]);
    assert.ok(tags.length > 0 && tags.every((t) => ok.has(t)), `${k}: теги ${[...new Set(tags)].join(',')}`);
    assert.ok(!/script|\son[a-z]+=|href/i.test(s), k);
    assert.equal((s.match(/</g) || []).length, (s.match(/>/g) || []).length, `${k}: скобки`);
  }
});
