// Версия по хешу сборки (scripts/stamp_build.mjs): ссылки на свои js/css получают ?v=<хеш содержимого>.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stampDir, stampHtml } from '../scripts/stamp_build.mjs';

const page = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="a.css"><link rel="manifest" href="/m.webmanifest"><link rel="icon" href="/f.svg">
<link rel="canonical" href="https://taiburyl.com/"><script src="https://static.cloudflareinsights.com/beacon.min.js"></script>
</head><body><script src="app.js"></script><script src="vendor/x.js"></script><script src="nope.js"></script><a href="#top">x</a></body></html>`;

function site() {
  const d = mkdtempSync(join(tmpdir(), 'tb-stamp-'));
  mkdirSync(join(d, 'vendor')); mkdirSync(join(d, 'puzzles')); mkdirSync(join(d, 'admin'));
  writeFileSync(join(d, 'index.html'), page);
  writeFileSync(join(d, 'admin', 'index.html'), '<head></head><script src="../app.js"></script><script src="/app.js"></script>');
  writeFileSync(join(d, 'a.css'), 'a{}'); writeFileSync(join(d, 'm.webmanifest'), '{}'); writeFileSync(join(d, 'f.svg'), '<svg/>');
  writeFileSync(join(d, 'app.js'), 'v1'); writeFileSync(join(d, 'vendor', 'x.js'), 'x');
  writeFileSync(join(d, 'puzzles', 'index.json'), '{"sets":{}}');
  return d;
}
const ver = (html, url) => (html.match(new RegExp(`${url.replace(/[.\/]/g, '\\$&')}\\?v=([0-9a-f]{10})`)) || [])[1];

test('свои js/css/manifest получают ?v=, чужие адреса, svg, якоря и несуществующие — нет', () => {
  const d = site();
  try {
    const r = stampDir(d);
    const h = readFileSync(join(d, 'index.html'), 'utf8');
    for (const u of ['a.css', '/m.webmanifest', 'app.js', 'vendor/x.js']) assert.ok(ver(h, u), u);
    assert.match(h, /href="\/f\.svg"/); assert.match(h, /src="nope\.js"/); assert.match(h, /href="https:\/\/taiburyl\.com\/"/);
    assert.match(h, /beacon\.min\.js"/); assert.match(h, /href="#top"/);
    assert.match(h, /<head>\s*<meta name="tb-data" content="[0-9a-f]{10}">/);
    const a = readFileSync(join(d, 'admin', 'index.html'), 'utf8');
    assert.equal(ver(a, '../app.js'), ver(h, 'app.js')); assert.equal(ver(a, '/app.js'), ver(h, 'app.js'));
    assert.equal(r.pages, 2);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('изменился файл — изменилась версия; не изменился — та же; повторный запуск не дублирует метку', () => {
  const d = site();
  try {
    stampDir(d);
    const h1 = readFileSync(join(d, 'index.html'), 'utf8');
    writeFileSync(join(d, 'app.js'), 'v2'); writeFileSync(join(d, 'puzzles', 'index.json'), '{"sets":{"x":1}}');
    stampDir(d);
    const h2 = readFileSync(join(d, 'index.html'), 'utf8');
    assert.notEqual(ver(h1, 'app.js'), ver(h2, 'app.js'));
    assert.equal(ver(h1, 'a.css'), ver(h2, 'a.css'));
    assert.notEqual(h1.match(/tb-data" content="(\w+)/)[1], h2.match(/tb-data" content="(\w+)/)[1]);
    assert.equal((h2.match(/\?v=/g) || []).length, 4); assert.equal((h2.match(/tb-data/g) || []).length, 1);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('настоящая сборка: index.html ссылается на все скрипты и стили с ?v=', () => {
  const { html } = stampHtml(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), new URL('../index.html', import.meta.url).pathname, new URL('..', import.meta.url).pathname, 'abc123');
  const local = [...html.matchAll(/<(?:script|link)[^>]*(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)].map((m) => m[1]).filter((u) => !/^https?:/.test(u));
  assert.ok(local.length >= 20);
  for (const u of local) assert.match(u, /\?v=[0-9a-f]{10}$/, u);
});

test('sw.js — выключатель: skipWaiting, clients.claim, чистит кэши, снимает регистрацию, без fetch-обработчика', () => {
  const s = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const k of ['skipWaiting()', 'clients.claim()', 'caches.delete', 'registration.unregister()', 'navigate(']) assert.ok(s.includes(k), k);
  assert.ok(!/addEventListener\(['"]fetch/.test(s));
});
