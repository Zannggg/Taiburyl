/* Тренажёр задач у ребёнка группы: решённая задача уходит на сервер (/api/group/progress, запись pz.<тема>-<уровень> / <id задачи>)
   и видна на втором устройстве после входа по коду; гостевой прогресс тренажёра на устройстве не меняется.
   Нужен бэкенд (как для space.e2e.cjs): sh deploy.sh && npx wrangler d1 migrations apply taiburyl --local --persist-to .e2e-state
                 npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1   (в другом окне)
                 node tests/e2e/trainer-sync.e2e.cjs     (BASE=http://127.0.0.1:8788) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { seedSpace } = require('./seed.cjs');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const rnd = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;

(async () => {
  const ip = rnd();
  const api = async (method, path, body, headers) => {
    const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', origin: BASE, 'cf-connecting-ip': ip, ...(headers || {}) }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json(); assert.ok(r.ok, `${method} ${path}: ${r.status} ${JSON.stringify(j)}`); return j;
  };
  const made = await seedSpace('group', 'Шахмат клубы');
  const key = { 'x-space-key': made.key };
  const kid = (await api('POST', '/api/space/children', { nickname: 'Тұлпар', avatar: 'at' }, key)).child;
  await api('POST', '/api/space/children', { nickname: 'Аққу', avatar: 'tura' }, key);

  const browser = await chromium.launch();
  const errors = [];
  const device = async (init) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, extraHTTPHeaders: { 'cf-connecting-ip': rnd() } });
    await ctx.addInitScript((i) => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); Object.entries(i).forEach(([k, v]) => localStorage.setItem(k, v)); } }, { 'tb-intro': '1', 'tb-tut': '1', 'tb-track': 'puzzles', ...(init || {}) });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.pz-dash');
    await p.click('#sndBtnM'); await p.click('#sndp [data-space=join]'); await p.fill('input[name=code]', made.space.join_code); await p.press('input[name=code]', 'Enter');
    await p.waitForSelector('.ax-tile');
    return [ctx, p];
  };
  const dbg = (p) => p.evaluate(() => window.TBTrainer.debug());
  const phase = (p, ph) => p.waitForFunction((x) => { const d = window.TBTrainer.debug(); return d && d.phase === x; }, ph, { timeout: 20000 });
  const tap = async (p, sq) => { const d = await dbg(p); let c = sq.charCodeAt(0) - 97, r = 8 - +sq[1]; if (d.flip) { c = 7 - c; r = 7 - r; } await p.click(`#scene .gc[data-c="${c}"][data-r="${r}"]`, { force: true }); };

  /* ---- устройство 1: на нём уже есть гостевой прогресс тренажёра ---- */
  const guest = JSON.stringify({ 'pin-1': { zzzzz: 3 } });
  const [c1, d1] = await device({ 'tb-pt': guest });
  await d1.click('.ax-tile:has(b:text-is("Тұлпар"))');
  const ov = await Promise.race([d1.waitForSelector('.ov.sp-ov', { timeout: 4000 }).then(() => true, () => false), d1.waitForSelector('.pz-dash', { timeout: 4000 }).then(() => false, () => false)]);
  if (ov) await d1.click('.sp-ov [data-x=no]');
  await d1.waitForSelector('.pz-dash'); await d1.click('#bnav [data-v=puzzles]'); await d1.waitForSelector('.pt-home');
  await d1.waitForFunction(() => /^0\/\d+/.test((document.querySelector('.pt-lvb[data-set="pin-1"] small') || {}).textContent || ''));
  ok('ребёнок группы открывает тренажёр с чистым прогрессом (гостевой не подмешан)');
  await d1.click('.pt-lvb[data-set="mateIn1-1"]'); await phase(d1, 'play');
  const z = await dbg(d1);
  await tap(d1, z.moves[1].slice(0, 2)); await tap(d1, z.moves[1].slice(2, 4)); await phase(d1, 'done');
  const token = await d1.evaluate(() => JSON.parse(localStorage.getItem('tb-dev')).token);
  let items = [];
  for (let i = 0; i < 40; i++) {
    items = (await api('GET', '/api/group/progress?child_id=' + kid.id, null, { authorization: 'Bearer ' + token })).items;
    if (items.some((x) => x.aul_id === 'pz.mateIn1-1')) break;
    await d1.waitForTimeout(250);
  }
  const rec = items.find((x) => x.aul_id === 'pz.mateIn1-1');
  assert.ok(rec, 'запись о задаче на сервере: ' + JSON.stringify(items));
  assert.equal(rec.task_id, z.id); assert.equal(rec.status, 'solved'); assert.equal(rec.stars, 3);
  assert.equal(await d1.evaluate(() => localStorage.getItem('tb-pt')), guest, 'гостевой прогресс тренажёра на устройстве не изменился');
  ok('решённая задача сохранена на сервере: pz.mateIn1-1 / ' + z.id + ', 3 звезды');
  await c1.close();

  /* ---- устройство 2: тот же ребёнок видит свой прогресс, другой ребёнок — нет ---- */
  const [c2, d2] = await device();
  await d2.click('.ax-tile:has(b:text-is("Тұлпар"))'); await d2.waitForSelector('.pz-dash'); await d2.click('#bnav [data-v=puzzles]'); await d2.waitForSelector('.pt-home');
  await d2.waitForFunction(() => /^1\/\d+/.test((document.querySelector('.pt-lvb[data-set="mateIn1-1"] small') || {}).textContent || ''), null, { timeout: 15000 });
  await d2.click('.pt-lvb[data-set="mateIn1-1"]'); await phase(d2, 'play');
  assert.notEqual((await dbg(d2)).id, z.id, 'открывается следующая нерешённая задача');
  ok('второе устройство: прогресс ребёнка подтянулся с сервера, открыта следующая задача');
  await d2.click('#whoChip'); await d2.waitForSelector('.ax-tile'); await d2.click('.ax-tile:has(b:text-is("Аққу"))'); await d2.waitForSelector('.pz-dash'); await d2.click('#bnav [data-v=puzzles]'); await d2.waitForSelector('.pt-home');
  await d2.waitForFunction(() => /^0\/\d+/.test((document.querySelector('.pt-lvb[data-set="mateIn1-1"] small') || {}).textContent || ''));
  ok('у другого ребёнка группы свой прогресс (0)');
  await c2.close();

  await api('DELETE', '/api/space', null, key);
  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join(' | '));
  ok('в консоли нет ошибок');
  await browser.close();
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
