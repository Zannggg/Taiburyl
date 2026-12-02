// Учёт рекламы ?src=… (экран в Нархозе): POST /api/src — анонимные счётчики «открыли / решили» по метке за сутки (Алматы),
// блок «Источники» в /api/admin/stats, таблица создаётся сама, если миграцию 0009 ещё не применили, предел новых меток в сутки,
// миграция 0009 и её копия для консоли.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { startServer, stopServer, client, register, makeAdmin, uniqueEmail, PASSWORD, ROOT, STATE, BASE } from './helpers.js';
import { normSrc, SRC_DAY_CAP } from '../functions/_lib/src.js';
import { SRC_TABLE_SQL } from '../functions/_lib/db.js';

before(startServer);
after(stopServer);

const sql = (command) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--json', '--command', command],
  { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).replace(/^[^[]*/, ''))[0].results;
const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
const hit = (src, ev, headers) => client().post('/api/src', { src, ev }, headers);

let admin;
async function adminClient() {
  if (admin) return admin;
  const email = uniqueEmail('srcadm');
  await register(client(), 'teacher', email);
  makeAdmin(email);
  admin = client();
  assert.equal((await admin.post('/api/auth/login', { email, password: PASSWORD })).status, 200);
  return admin;
}
const sources = async () => (await (await adminClient()).get('/api/admin/stats')).data.sources;

test('метка: латиница, цифры, дефис, 1–32 символа; хранится в нижнем регистре', () => {
  assert.equal(normSrc('narxoz-screen'), 'narxoz-screen');
  assert.equal(normSrc('Narxoz-Screen-2'), 'narxoz-screen-2');
  assert.equal(normSrc('a'.repeat(32)), 'a'.repeat(32));
  for (const bad of ['', 'a'.repeat(33), 'narxoz_screen', 'narxoz screen', 'нархоз', 'a.b', 'a/b', 'é', null, undefined, 42, ['x']]) assert.equal(normSrc(bad), null, String(bad));
});

test('POST /api/src: неверные метка, событие, тип и чужой Origin отклоняются', async () => {
  for (const src of ['', 'a'.repeat(33), 'bad_src', 'bad src', 'нархоз', 7]) {
    const r = await hit(src, 'open');
    assert.equal(r.status, 400, String(src)); assert.equal(r.data.error.field, 'src');
  }
  for (const ev of ['view', '', 'opens', 'constructor', '__proto__', null]) {
    const r = await hit('narxoz-screen', ev);
    assert.equal(r.status, 400, String(ev)); assert.equal(r.data.error.field, 'ev');
  }
  assert.equal((await hit('evil', 'open', { origin: 'https://evil.example' })).status, 403);
  const raw = await fetch(BASE + '/api/src', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{"src":"x","ev":"open"}' });
  assert.equal(raw.status, 415);
  assert.equal((await client().get('/api/src')).status, 405);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM src_stats WHERE src IN ('evil','x','bad_src')`)[0].n, 0);
});

test('счётчики «открыли / решили» по метке за сутки; без cookie и IP; видны в /api/admin/stats → sources', async () => {
  const before = (await sources()).totals.find((t) => t.src === 'narxoz-screen');
  const b = before ? before.today : { opens: 0, solves: 0 };
  const r = await hit('Narxoz-Screen', 'open');
  assert.equal(r.status, 200); assert.equal(r.data.counted, true);
  assert.equal(r.setCookie, null, 'cookie не ставится');
  await hit('narxoz-screen', 'open'); await hit('narxoz-screen', 'solve');
  await hit('instagram-bio', 'open');
  // в таблице только сутки, метка и два числа
  assert.deepEqual(sql(`SELECT name FROM pragma_table_info('src_stats') ORDER BY cid`).map((c) => c.name), ['day', 'src', 'opens', 'solves']);
  const row = sql(`SELECT * FROM src_stats WHERE src = 'narxoz-screen' AND day = '${today()}'`)[0];
  assert.deepEqual(row, { day: today(), src: 'narxoz-screen', opens: b.opens + 2, solves: b.solves + 1 });

  const s = await sources();
  const n = s.totals.find((t) => t.src === 'narxoz-screen');
  assert.deepEqual(n.today, { opens: b.opens + 2, solves: b.solves + 1 });
  assert.ok(n.d7.opens >= n.today.opens && n.d30.opens >= n.d7.opens);
  assert.deepEqual(s.by_day.find((d) => d.src === 'narxoz-screen' && d.date === today()), { date: today(), src: 'narxoz-screen', opens: b.opens + 2, solves: b.solves + 1 });
  assert.ok(s.totals.find((t) => t.src === 'instagram-bio'));
  // старые дни: попадают в 7/30 дней, но не в «сегодня»; старше 30 дней — не видны
  const d3 = new Date(Date.now() + 5 * 3600e3 - 3 * 86400e3).toISOString().slice(0, 10);
  const d40 = new Date(Date.now() + 5 * 3600e3 - 40 * 86400e3).toISOString().slice(0, 10);
  sql(`INSERT INTO src_stats (day, src, opens, solves) VALUES ('${d3}', 'old-src', 5, 4), ('${d40}', 'ancient-src', 9, 9)`);
  const s2 = await sources();
  const o = s2.totals.find((t) => t.src === 'old-src');
  assert.deepEqual([o.today, o.d7, o.d30], [{ opens: 0, solves: 0 }, { opens: 5, solves: 4 }, { opens: 5, solves: 4 }]);
  assert.equal(s2.totals.find((t) => t.src === 'ancient-src'), undefined);
  // не админ статистику не видит
  assert.equal((await client().get('/api/admin/stats')).status, 404);
});

test('предел новых меток в сутки: после предела новые не заводятся, уже заведённые считаются дальше', async () => {
  const d = today();
  const have = sql(`SELECT COUNT(*) AS n FROM src_stats WHERE day = '${d}'`)[0].n;
  const values = Array.from({ length: SRC_DAY_CAP - have }, (_, i) => `('${d}', 'fill-${i}', 1, 0)`);
  for (let i = 0; i < values.length; i += 100) sql(`INSERT INTO src_stats (day, src, opens, solves) VALUES ${values.slice(i, i + 100).join(',')}`);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM src_stats WHERE day = '${d}'`)[0].n, SRC_DAY_CAP);
  const r = await hit('one-more-src', 'open');
  assert.equal(r.status, 200); assert.equal(r.data.counted, false);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM src_stats WHERE src = 'one-more-src'`)[0].n, 0);
  assert.equal((await hit('narxoz-screen', 'solve')).data.counted, true);
  sql(`DELETE FROM src_stats WHERE src LIKE 'fill-%'`);
});

test('без таблицы (миграция 0009 не применена): статистика не падает, первый же учёт создаёт таблицу', async () => {
  sql('DROP TABLE src_stats');
  const s = await sources();
  assert.deepEqual(s, { totals: [], by_day: [] });
  const r = await hit('narxoz-screen', 'open');
  assert.equal(r.status, 200); assert.equal(r.data.counted, true);
  assert.deepEqual(sql(`SELECT src, opens, solves FROM src_stats`), [{ src: 'narxoz-screen', opens: 1, solves: 0 }]);
});

test('миграция 0009: только новая таблица, повтор безопасен; копия для консоли и SQL в db.js — то же самое', () => {
  const STATE3 = join(ROOT, 'tests', '.state-src');
  const run = (args) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE3, '--json', ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const q = (s) => JSON.parse(run(['--command', s]).replace(/^[^[]*/, ''))[0].results;
  rmSync(STATE3, { recursive: true, force: true });
  run(['--file', 'migrations/0001_init.sql']);
  const tables = () => q(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_%' ESCAPE '\\' AND name NOT LIKE 'sqlite%' ORDER BY name`).map((t) => t.name);
  const before = tables();
  run(['--file', 'migrations/0009_src_stats.sql']);
  run(['--file', 'migrations/0009_src_stats.sql']);
  assert.deepEqual(tables(), [...before, 'src_stats'].sort());
  assert.throws(() => run(['--command', `INSERT INTO src_stats (day, src) VALUES ('2026-12-02', '${'a'.repeat(33)}')`]));
  assert.throws(() => run(['--command', `INSERT INTO src_stats (day, src) VALUES ('2026-12', 'x')`]));
  rmSync(STATE3, { recursive: true, force: true });
  const norm = (s) => s.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').replace(/\s*;\s*$/, '').trim();
  const mig = readFileSync(join(ROOT, 'migrations/0009_src_stats.sql'), 'utf8');
  const con = readFileSync(join(ROOT, 'migrations/console/0009_src_stats.sql'), 'utf8');
  assert.ok(!/--/.test(con), 'в копии для консоли остались комментарии');
  assert.equal(norm(con), norm(mig));
  assert.equal(norm(SRC_TABLE_SQL), norm(mig));
});
