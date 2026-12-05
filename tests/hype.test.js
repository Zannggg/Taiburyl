// «Жылдам» и механики азарта (миграция 0010): последовательность и проверка партии, комбо-очки, рекорды, ники и фильтр мата,
// недельная таблица (только взрослые, без скрытых), таблица группы (только её участники), задача дня, челленджи /c/<slug>,
// «Жасыру / Скрыть» у админа, метрики в /api/admin/stats, удаление аккаунта, миграция 0010 и её копия для консоли.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { startServer, stopServer, client, register, makeAdmin, uniqueEmail, PASSWORD, ROOT, STATE, BASE } from './helpers.js';
import { rushSequence, scoreOf, checkRun, isBadNick, parseNick, genNick, NICK_WORDS, weekStart, dailyId, RUSH_POOL, MODES, nickKey, retention } from '../functions/_lib/hype.js';

before(startServer);
after(stopServer);

const sql = (command) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--json', '--command', command],
  { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).replace(/^[^[]*/, ''))[0].results;
let devN = 0;
const device = () => `dev-${Date.now().toString(36)}-${(devN++).toString(36)}-abcdefgh`;
const ago = (runId, sec) => sql(`UPDATE rush_runs SET started_at = started_at - ${sec} WHERE id = '${runId}'`);

let admin;
async function adminClient() {
  if (admin) return admin;
  const email = uniqueEmail('hypeadm');
  await register(client(), 'teacher', email);
  makeAdmin(email);
  admin = client();
  assert.equal((await admin.post('/api/auth/login', { email, password: PASSWORD })).status, 200);
  return admin;
}
async function adult(role = 'self') { const c = client(); const r = await register(c, role); return { c, user: r.user }; }
// партия: старт, «прошло sec секунд», финиш с results
async function play(c, dev, results, { mode = 3, sec = 60, extra = {}, headers } = {}) {
  const s = await c.post('/api/hype/rush/start', { mode, device: dev, ...extra }, headers);
  assert.equal(s.status, 200, JSON.stringify(s.data));
  if (sec) ago(s.data.run_id, sec);
  const f = await c.post('/api/hype/rush/finish', { run_id: s.data.run_id, device: dev, results }, headers);
  return { s, f };
}

test('логика: последовательность по нарастающей и воспроизводимая, комбо ×2/×3, проверка партии', () => {
  const a = rushSequence(42, 70), b = rushSequence(42, 70);
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, 70);
  const rate = new Map(RUSH_POOL);
  assert.ok(rate.get(a[0]) < 750 && rate.get(a[25]) > 1300, `${rate.get(a[0])} … ${rate.get(a[25])}`);
  assert.notDeepEqual(rushSequence(43, 70), a);
  assert.deepEqual(scoreOf([1, 1, 1, 1, 1, 1, 1]), { score: 1 + 1 + 2 + 2 + 2 + 3 + 3, solved: 7, errors: 0 });
  assert.deepEqual(scoreOf([1, 1, 1, 0, 1]), { score: 1 + 1 + 2 + 1, solved: 4, errors: 1 });
  const run = { mode: 3, started_at: 1000 };
  assert.equal(checkRun(run, [1, 1, 0, 1], 1060).score, 3);
  assert.throws(() => checkRun(run, [1], 1000 + 180 + 16), /RUN_EXPIRED/);
  assert.throws(() => checkRun(run, [0, 0, 0, 0], 1060), /BAD_REQUEST/);            // больше 3 ошибок
  assert.throws(() => checkRun(run, [0, 0, 0, 1], 1060), /BAD_REQUEST/);            // после 3-й ошибки ходов нет
  assert.throws(() => checkRun(run, Array(20).fill(1), 1005), /TOO_FAST/);
  assert.throws(() => checkRun(run, [1, 2], 1060), /BAD_REQUEST/);
  assert.throws(() => checkRun(run, Array(MODES[3].len + 1).fill(1), 1170), /BAD_REQUEST/);
  assert.ok(RUSH_POOL.some((p) => p[0] === dailyId('2026-12-14')));
  assert.equal(new Date(weekStart(Date.UTC(2026, 11, 5, 10) / 1000) * 1000).toISOString(), '2026-11-29T19:00:00.000Z');   // пн 00:00 Алматы
});

test('ники: 3–20 букв/цифр/дефис, фильтр мата kk/ru/en с похожими буквами и разделителями; предложенные ники чистые', () => {
  for (const bad of ['хуй', 'Xyй', 'h.u.i', 'ПИЗДА', 'p1zd4', 'blyat', 'с у к а', 'F.U.C.K', 'қотақ', 'жалап', 'каншык', 'nigga', 'Ebat-1']) assert.ok(isBadNick(bad), bad);
  for (const ok of ['Сұңқар-42', 'Барыс-7', 'Arman', 'Әлихан', 'Kotya', 'Hyper', 'Ақбота', 'Жұлдыз-3', 'Ақбөкен-9', 'Daniyar']) assert.ok(!isBadNick(ok), ok);
  for (const w of NICK_WORDS) for (let i = 0; i < 100; i++) assert.ok(!isBadNick(`${w}-${i}`), `${w}-${i}`);   /* «Тұлпар-3» не путать с мат-корнями */
  assert.ok(isBadNick('Сука-1') && isBadNick('fuck-7') && isBadNick('Pi-zda'));
  for (let i = 0; i < 50; i++) assert.equal(parseNick(genNick()).length > 0, true);
  for (const bad of ['ab', 'a'.repeat(21), 'Сұңқар 42', '-Барыс', 'Барыс-', 'a.b', 'email@x.kz', '<b>']) assert.throws(() => parseNick(bad), /INVALID_NICK/, bad);
  assert.throws(() => parseNick('сука-99'), /BAD_NICK/);
  assert.equal(nickKey('Сұңқар-42'), nickKey('сұңқар42'));
});

test('Жылдам гостя: старт, финиш, счёт с комбо; чужое устройство, повтор и просрочка отклоняются', async () => {
  const c = client(), dev = device();
  assert.equal((await c.post('/api/hype/rush/start', { mode: 4, device: dev })).data.error.code, 'BAD_REQUEST');
  assert.equal((await c.post('/api/hype/rush/start', { mode: 3, device: 'short' })).data.error.code, 'BAD_REQUEST');
  const s = await c.post('/api/hype/rush/start', { mode: 3, device: dev });
  assert.equal(s.status, 200);
  assert.equal(s.data.ids.length, MODES[3].len); assert.equal(s.data.sec, 180); assert.equal(s.data.best, null);
  ago(s.data.run_id, 40);
  assert.equal((await c.post('/api/hype/rush/finish', { run_id: s.data.run_id, device: device(), results: [1] })).status, 404);
  const f = await c.post('/api/hype/rush/finish', { run_id: s.data.run_id, device: dev, results: [1, 1, 1, 1, 0, 1] });
  assert.equal(f.status, 200, JSON.stringify(f.data));
  assert.deepEqual([f.data.score, f.data.solved, f.data.errors, f.data.best, f.data.rank], [1 + 1 + 2 + 2 + 1, 5, 1, null, null]);
  assert.equal((await c.post('/api/hype/rush/finish', { run_id: s.data.run_id, device: dev, results: [1] })).data.error.code, 'RUN_FINISHED');
  const late = await c.post('/api/hype/rush/start', { mode: 5, device: dev });
  ago(late.data.run_id, 400);
  assert.equal((await c.post('/api/hype/rush/finish', { run_id: late.data.run_id, device: dev, results: [1] })).data.error.code, 'RUN_EXPIRED');
  const fast = await c.post('/api/hype/rush/start', { mode: 3, device: dev });
  assert.equal((await c.post('/api/hype/rush/finish', { run_id: fast.data.run_id, device: dev, results: Array(10).fill(1) })).data.error.code, 'TOO_FAST');
  // в базе — только солёный хеш устройства
  const row = sql(`SELECT device_hash FROM rush_runs WHERE id = '${s.data.run_id}'`)[0];
  assert.match(row.device_hash, /^[0-9a-f]{64}$/); assert.notEqual(row.device_hash, dev);
});

test('взрослый: рекорд, место в недельной таблице по нику; без ника и скрытый — не в таблице; дети — никогда', async () => {
  const a = await adult('self'), b = await adult('parent'), dev = device();
  // без ника в таблице нет, но рекорд сохраняется
  const r1 = await play(a.c, dev, [1, 1, 1]);
  assert.equal(r1.f.data.record, true); assert.equal(r1.f.data.best, 4); assert.equal(r1.f.data.rank, null);
  const me0 = (await a.c.get('/api/hype/me')).data;
  assert.equal(me0.nick, null); assert.ok(me0.suggest); assert.equal(me0.stats.rush3_best, 4);
  assert.equal((await a.c.put('/api/hype/me', { nick: 'сука-1' })).data.error.code, 'BAD_NICK');
  assert.equal((await a.c.put('/api/hype/me', { nick: 'x' })).data.error.code, 'INVALID_NICK');
  const nickA = 'Барыс-' + (Date.now() % 1000);
  assert.equal((await a.c.put('/api/hype/me', { nick: nickA })).data.nick, nickA);
  assert.equal((await b.c.put('/api/hype/me', { nick: nickA.toLowerCase() })).data.error.code, 'NICK_TAKEN');
  await play(a.c, dev, [1, 1, 1, 1, 1, 1, 1]);   // 14
  const r2 = await play(a.c, dev, [1, 0]);
  assert.equal(r2.f.data.record, false); assert.equal(r2.f.data.best, 14); assert.ok(r2.f.data.rank >= 1);
  let w = (await client().get('/api/hype/board?scope=week&mode=3')).data;
  const row = w.rows.find((x) => x.nick === nickA);
  assert.equal(row.score, 14); assert.ok(!('id' in row)); assert.equal(row.me, false);
  assert.equal((await a.c.get('/api/hype/board?scope=week')).data.rows.find((x) => x.nick === nickA).me, true);
  // скрыть себя
  assert.equal((await a.c.put('/api/hype/me', { lb_hidden: true })).data.lb_hidden, 1);
  w = (await client().get('/api/hype/board?scope=week')).data;
  assert.ok(!w.rows.some((x) => x.nick === nickA));
  await a.c.put('/api/hype/me', { lb_hidden: false });
  // ребёнок группы играет, но в недельную таблицу не попадает
  const g = client();
  const sp = await g.post('/api/space', { type: 'group', name: 'Ойыншылар', track: 'puzzles' });
  const key = { 'x-space-key': sp.data.key };
  const kid = (await g.post('/api/space/children', { nickname: 'Құлан', avatar: 'at' }, key)).data.child;
  const j = await client().post('/api/group/join', { code: sp.data.space.join_code });
  const auth = { authorization: 'Bearer ' + j.data.token };
  const kd = device();
  const kr = await play(client(), kd, Array(8).fill(1), { extra: { child_id: kid.id }, headers: auth });
  assert.equal(kr.f.status, 200); assert.equal(kr.f.data.best, 17); assert.equal(kr.f.data.rank, null);
  w = (await client().get('/api/hype/board?scope=week')).data;
  assert.ok(!w.rows.some((x) => x.nick === 'Құлан'));
  assert.equal((await client().put('/api/hype/me', { child_id: kid.id, nick: 'Барыс-500' }, auth)).data.error.code, 'ADULT_ONLY');
  // таблица группы: видят участники (токен устройства) и учитель-владелец; посторонний — нет
  const gb = (await client().get(`/api/hype/board?scope=group&child_id=${kid.id}`, auth)).data;
  assert.deepEqual(gb.rows.map((x) => [x.nick, x.score, x.me]), [['Құлан', 17, true]]);
  assert.equal((await client().get('/api/hype/board?scope=group')).status, 401);
  assert.equal((await a.c.get(`/api/hype/board?scope=group&space_id=${sp.data.space.id}`)).status, 404);
  assert.equal((await client().get(`/api/hype/board?scope=group&child_id=${kid.id}`, { authorization: 'Bearer nope' })).status, 401);
});

test('статистика игрока: PUT проверяет границы, точка рейтинга за день, рекорд не уменьшается', async () => {
  const a = await adult('self');
  const st = { rating: 1310, rd: 120, vol: 0.06, rated_n: 12, streak: 3, streak_best: 5, last_day: '2026-12-05', freeze_week: null, goal: 10, day: '2026-12-05', day_count: 4, rush3_best: 0, rush5_best: 2 };
  const r = await a.c.put('/api/hype/me', { stats: st });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.stats.rating, 1310); assert.equal(r.data.points.length, 1); assert.equal(r.data.points[0].rating, 1310);
  for (const [k, v] of [['rating', 5000], ['goal', 0], ['vol', 2], ['last_day', '5.12.2026'], ['streak', -1]]) {
    assert.equal((await a.c.put('/api/hype/me', { stats: { ...st, [k]: v } })).status, 400, k);
  }
  await play(a.c, device(), [1, 1, 1, 1]);   // рекорд 6
  const r2 = await a.c.put('/api/hype/me', { stats: { ...st, rush3_best: 0, streak_best: 1 } });
  assert.equal(r2.data.stats.rush3_best, 6); assert.equal(r2.data.stats.streak_best, 5);
  assert.equal((await client().get('/api/hype/me')).status, 401);
});

test('задача дня: одна для всех; один ответ в день; доля решивших и «быстрее, чем»', async () => {
  const d = (await client().get('/api/hype/daily')).data;
  assert.match(d.day, /^\d{4}-\d{2}-\d{2}$/); assert.equal(d.id, dailyId(d.day));
  const before = d.n;
  const r1 = await client().post('/api/hype/daily', { device: device(), solved: true, ms: 50000 });
  const r2 = await client().post('/api/hype/daily', { device: device(), solved: true, ms: 10000 });
  const dev3 = device();
  const r3 = await client().post('/api/hype/daily', { device: dev3, solved: false, ms: 9000 });
  assert.equal(r1.status, 200); assert.equal(r3.data.faster_pct, null); assert.equal(r3.data.solved, false);
  assert.equal(r3.data.n, before + 3);
  assert.ok(r2.data.faster_pct >= 0 && r2.data.faster_pct <= 100);
  const again = await client().post('/api/hype/daily', { device: dev3, solved: true, ms: 1000 });
  assert.equal(again.data.solved, false, 'первый ответ дня остаётся');
  assert.equal((await client().post('/api/hype/daily', { device: device(), solved: 'yes', ms: 1 })).status, 400);
});

test('челлендж: админ создаёт событие, гость вступает с ником и галочкой 18+, играет; таблица события; скрыть строку', async () => {
  const ad = await adminClient();
  const slug = 'narxoz-' + (Date.now() % 100000);
  const pad = (n) => String(n).padStart(2, '0');
  const loc = (t) => { const d = new Date((t + 5 * 3600) * 1000); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
  const now = Math.floor(Date.now() / 1000);
  assert.equal((await client().post('/api/admin/events', { slug, title: 'Демо', starts: loc(now - 3600), ends: loc(now + 3600) })).status, 404);
  assert.equal((await ad.post('/api/admin/events', { slug: 'Bad Slug', title: 'x', starts: loc(now), ends: loc(now + 60) })).data.error.code, 'BAD_REQUEST');
  assert.equal((await ad.post('/api/admin/events', { slug, title: 'x', starts: loc(now + 60), ends: loc(now) })).data.error.code, 'INVALID_DATE');
  const ce = await ad.post('/api/admin/events', { slug, title: 'Нархоз демо-күні', starts: loc(now - 3600), ends: loc(now + 3600), mode: 3 });
  assert.equal(ce.status, 201, JSON.stringify(ce.data));
  assert.equal((await ad.post('/api/admin/events', { slug, title: 'x', starts: loc(now), ends: loc(now + 60) })).data.error.code, 'SLUG_TAKEN');
  assert.equal((await client().get('/api/hype/event/nope-nope')).status, 404);
  const pub = (await client().get(`/api/hype/event/${slug}`)).data;
  assert.equal(pub.event.state, 'live'); assert.equal(pub.event.title, 'Нархоз демо-күні'); assert.deepEqual(pub.board, []); assert.ok(pub.suggest); assert.equal(pub.me, null);
  // гость: без галочки и с плохим ником — нет; до вступления играть нельзя
  const g1 = client(), d1 = device();
  assert.equal((await g1.post(`/api/hype/event/${slug}`, { device: d1, nick: 'Барыс-7' })).data.error.code, 'ADULT_REQUIRED');
  assert.equal((await g1.post(`/api/hype/event/${slug}`, { device: d1, nick: 'хуй-1', adult: true })).data.error.code, 'BAD_NICK');
  assert.equal((await g1.post('/api/hype/rush/start', { mode: 3, device: d1, event: slug })).data.error.code, 'EVENT_JOIN_FIRST');
  assert.equal((await g1.post(`/api/hype/event/${slug}`, { device: d1, nick: 'Барыс-7', adult: true })).status, 200);
  const g2 = client(), d2 = device();
  assert.equal((await g2.post(`/api/hype/event/${slug}`, { device: d2, nick: 'барыс7', adult: true })).data.error.code, 'NICK_TAKEN');
  assert.equal((await g2.post(`/api/hype/event/${slug}`, { device: d2, nick: 'Қыран-12', adult: true })).status, 200);
  assert.equal((await g1.post('/api/hype/rush/start', { mode: 5, device: d1, event: slug })).data.error.code, 'BAD_REQUEST');
  const p1 = await play(g1, d1, [1, 1, 1, 1, 1], { extra: { event: slug } });
  assert.deepEqual([p1.f.data.score, p1.f.data.rank, p1.f.data.record], [8, 1, true]);
  const p2 = await play(g2, d2, [1, 1, 1, 1, 1, 1, 1], { extra: { event: slug } });
  assert.equal(p2.f.data.rank, 1);
  const ev = (await client().get(`/api/hype/event/${slug}`, { 'x-device': d1 })).data;
  assert.deepEqual(ev.board.map((r) => [r.rank, r.nick, r.score]), [[1, 'Қыран-12', 14], [2, 'Барыс-7', 8]]);
  assert.deepEqual(ev.me, { nick: 'Барыс-7', best: 8, rank: 2, hidden: false });
  assert.ok(!ev.board.some((r) => 'id' in r)); assert.equal(ev.admin, false);
  // событие не попадает в недельную таблицу; админ видит id и скрывает строку — она пропадает сразу
  const adv = (await ad.get(`/api/hype/event/${slug}`)).data;
  assert.equal(adv.admin, true);
  const id2 = adv.board[0].id;
  assert.equal((await client().post('/api/admin/hide', { kind: 'event', id: id2, hidden: true })).status, 404);
  assert.equal((await ad.post('/api/admin/hide', { kind: 'event', id: id2, hidden: true })).status, 200);
  assert.deepEqual((await client().get(`/api/hype/event/${slug}`)).data.board.map((r) => r.nick), ['Барыс-7']);
  const full = (await ad.get(`/api/admin/events/${ce.data.event.id}`)).data;
  assert.deepEqual(full.board.map((r) => [r.nick, r.hidden]), [['Қыран-12', true], ['Барыс-7', false]]);
  // конец события: играть нельзя
  assert.equal((await ad.put(`/api/admin/events/${ce.data.event.id}`, { title: 'Нархоз', starts: loc(now - 7200), ends: loc(now - 3600) })).status, 200);
  assert.equal((await g1.post('/api/hype/rush/start', { mode: 3, device: d1, event: slug })).data.error.code, 'EVENT_CLOSED');
  assert.equal((await client().get(`/api/hype/event/${slug}`)).data.event.state, 'over');
  const list = (await ad.get('/api/admin/events')).data.events.find((e) => e.slug === slug);
  assert.deepEqual([list.players, list.runs], [2, 2]);
  assert.equal((await ad.del(`/api/admin/events/${ce.data.event.id}`)).status, 200);
  assert.equal((await client().get(`/api/hype/event/${slug}`)).status, 404);
});

test('админ скрывает взрослого в недельной таблице: он не может открыть себя сам', async () => {
  const ad = await adminClient();
  const a = await adult('self');
  const nick = 'Тарлан-' + (Date.now() % 1000);
  await a.c.put('/api/hype/me', { nick });
  await play(a.c, device(), [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], { sec: 100 });
  const row = (await ad.get('/api/hype/board?scope=week')).data.rows.find((r) => r.nick === nick);
  assert.ok(row && row.id);
  assert.equal((await ad.post('/api/admin/hide', { kind: 'week', id: row.id, hidden: true })).status, 200);
  assert.ok(!(await client().get('/api/hype/board?scope=week')).data.rows.some((r) => r.nick === nick));
  assert.equal((await a.c.put('/api/hype/me', { lb_hidden: false })).data.lb_hidden, 2);
  assert.ok(!(await client().get('/api/hype/board?scope=week')).data.rows.some((r) => r.nick === nick));
});

test('/c/<slug>: переход в приложение /?c=<slug>, экран ?screen=1 отдаётся без перехода; ?src=share — сразу приложение', async () => {
  const r = await fetch(`${BASE}/c/Narxoz?lang=ru`, { redirect: 'manual' });
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/?c=narxoz&lang=ru');
  const bad = await fetch(`${BASE}/c/a..b`, { redirect: 'manual' });
  assert.equal(bad.status, 302); assert.equal(new URL(bad.headers.get('location'), BASE).pathname, '/');
  const sh = await fetch(`${BASE}/?src=share`);
  assert.ok(!/screen\.js/.test(await sh.text()), '?src=share не должен открывать рекламную страницу');
});

test('«Бөлісу» и метрики Жылдам в /api/admin/stats: игры, средний счёт, D1/D7, нажатия и открытия ?src=share', async () => {
  assert.equal((await client().post('/api/hype/share', { how: 'fax' })).status, 400);
  assert.equal((await client().post('/api/hype/share', { how: 'button' })).data.counted, true);
  await client().post('/api/hype/share', { how: 'copy' });
  await client().post('/api/hype/share', { how: 'button' });
  await client().post('/api/src', { src: 'share', ev: 'open' });
  const h = (await (await adminClient()).get('/api/admin/stats')).data.hype;
  assert.ok(h.today.games >= 1); assert.ok(h.today.avg > 0); assert.ok(h.d30.players >= 1);
  assert.ok(h.shares.clicks.today >= 2); assert.ok(h.shares.opens.today >= 1);
  assert.ok('d1' in h.retention && 'd7' in h.retention);
  // retention на синтетических данных: 2 устройства начали в день 100, одно вернулось на день 101, никто — на 107
  const D = 86400, t = (d) => d * D - 5 * 3600 + 100;
  const runs = [{ device_hash: 'a', started_at: t(100) }, { device_hash: 'a', started_at: t(101) }, { device_hash: 'b', started_at: t(100) }, { device_hash: 'c', started_at: t(110) }];
  const firsts = [{ device_hash: 'a', first: t(100) }, { device_hash: 'b', first: t(100) }, { device_hash: 'c', first: t(110) }];
  assert.deepEqual(retention(runs, firsts, 110), { d1: { cohort: 2, returned: 1, pct: 50 }, d7: { cohort: 2, returned: 0, pct: 0 } });
});

test('удаление аккаунта удаляет и статистику, и партии «своего профиля»', async () => {
  const a = await adult('self');
  await a.c.put('/api/hype/me', { nick: 'Самал-' + (Date.now() % 1000) });
  await play(a.c, device(), [1, 1]);
  const cid = sql(`SELECT id FROM children WHERE owner_id = '${a.user.id}' AND is_self = 1`)[0].id;
  assert.equal(sql(`SELECT COUNT(*) AS n FROM rush_runs WHERE child_id = '${cid}'`)[0].n, 1);
  const del = await a.c.del('/api/auth/account', { password: PASSWORD });
  assert.equal(del.status, 200, JSON.stringify(del.data));
  assert.equal(sql(`SELECT COUNT(*) AS n FROM rush_runs WHERE child_id = '${cid}'`)[0].n, 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM player_stats WHERE child_id = '${cid}'`)[0].n, 0);
});

test('миграция 0010 на данных 0001–0009 ничего не теряет; копия для консоли без комментариев даёт ту же схему', () => {
  const STATE2 = join(ROOT, 'tests', '.state-mig10');
  const run = (args) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE2, '--json', ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const q = (s) => JSON.parse(run(['--command', s]).replace(/^[^[]*/, ''))[0].results;
  const files = ['0001_init', '0002_support', '0003_spaces', '0004_homework', '0005_accounts', '0006_assessments', '0007_self_learner', '0008_subscriptions', '0009_src_stats'];
  const schemas = [];
  for (const last of ['migrations/0010_puzzle_hype.sql', 'migrations/console/0010_puzzle_hype.sql']) {
    rmSync(STATE2, { recursive: true, force: true });
    for (const f of files) run(['--file', `migrations/${f}.sql`]);
    run(['--command', `INSERT INTO users (id,email,password_hash,role,lang,consent_at,consent_version,adult_confirmed,created_at) VALUES ('u1','a@example.com','h','parent','kk',1,'v',1,1)`]);
    run(['--command', `INSERT INTO children (id,owner_id,nickname,avatar,created_at) VALUES ('c1','u1','Н','at',1)`]);
    run(['--file', last]);
    assert.deepEqual(q(`SELECT nick, lb_hidden FROM users`), [{ nick: null, lb_hidden: 0 }]);
    assert.equal(q('SELECT COUNT(*) AS n FROM children')[0].n, 1);
    assert.throws(() => run(['--command', `UPDATE users SET nick = 'ab'`]));
    schemas.push(q(`SELECT name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name`).map((r) => r.name));
  }
  assert.deepEqual(schemas[0], schemas[1]);
  assert.ok(!/--/.test(readFileSync(join(ROOT, 'migrations/console/0010_puzzle_hype.sql'), 'utf8')), 'в копии для консоли остались комментарии');
  rmSync(STATE2, { recursive: true, force: true });
});
