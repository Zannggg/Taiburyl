/* P4: «Талдау» — тест уровня и отчёт. Новичок → «Тестті бастау» → 12 задач разных тем без подсказок, одна попытка,
   ошибка — правильный ход словами; сложность подстраивается (после верных — выше, после ошибок — ниже);
   отчёт: уровень, слабые и сильные темы с точностью, рекомендованные наборы «Бастау»; история и изменение уровня;
   прерванный тест не сохраняется. 1920×1080 и 360 px.
   Запуск: sh deploy.sh && (python3 -m http.server 8765 --directory deploy) &   BASE=http://127.0.0.1:8765 node tests/e2e/assess.e2e.cjs */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || `http://127.0.0.1:${process.env.PORT || '8765'}`;
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); localStorage.setItem('tb-track', 'puzzles'); } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.pz-dash');
    return [ctx, p];
  };
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}`); };
  const dbg = (p) => p.evaluate(() => window.TBTrainer.debug());
  const phase = (p, ph) => p.waitForFunction((x) => { const d = window.TBTrainer.debug(); return d && d.phase === x; }, ph, { timeout: 20000 });
  const tap = async (p, sq) => { const d = await dbg(p); let c = sq.charCodeAt(0) - 97, r = 8 - +sq[1]; if (d.flip) { c = 7 - c; r = 7 - r; } await p.click(`#scene .gc[data-c="${c}"][data-r="${r}"]`, { force: true }); };
  const play = async (p, uci) => { await tap(p, uci.slice(0, 2)); await tap(p, uci.slice(2, 4)); };
  const solve = async (p) => {
    for (;;) {
      const d = await dbg(p); if (d.phase === 'done') return;
      await phase(p, 'play'); const e = await dbg(p); await play(p, e.moves[e.idx]);
      await p.waitForFunction((i) => { const x = window.TBTrainer.debug(); return x.phase === 'done' || (x.phase === 'play' && x.idx > i); }, e.idx, { timeout: 15000 });
    }
  };
  const fail = async (p) => {
    await phase(p, 'play');
    const w = await p.evaluate(() => { const d = window.TBTrainer.debug(), g = new window.Chess(d.fen);
      for (const m of g.moves({ verbose: true })) { const u = m.from + m.to; if (u === d.moves[d.idx].slice(0, 4) || m.promotion) continue; const h = new window.Chess(d.fen); h.move(m); if (!h.isCheckmate()) return u; } return null; });
    await play(p, w); await phase(p, 'wrong');
  };
  const est = (p) => p.evaluate(() => window.TBAssess.debug().est);
  /* один тест: решить первые `good` задач, остальные — с ошибкой */
  const runTest = async (p, good, checks) => {
    const ests = [];
    for (let i = 0; i < 12; i++) {
      await p.waitForFunction((k) => { const d = window.TBAssess.debug(); const t = window.TBTrainer.debug(); return d && d.i === k && t && t.phase === 'play'; }, i, { timeout: 30000 });
      if (checks && i === 0) await checks();
      if (i < good) await solve(p); else await fail(p);
      ests.push(await est(p));
      await p.click('#ptTNext');
    }
    await p.waitForSelector('.ts-rep');
    return ests;
  };

  /* ---- 1. компьютер: новичок проходит тест ---- */
  const [c1, p1] = await mk(1920, 1080);
  assert.equal(await p1.locator('.hm-tile[data-tile=test]').count(), 1);
  await p1.click('.hm-tile[data-tile=test]'); await p1.waitForSelector('#tsStart');
  assert.match(await p1.textContent('.ts-page'), /12 есеп, әр тақырыптан бір-бірден/); assert.match(await p1.textContent('.ts-page'), /Тест әлі өтілмеген/);
  await p1.click('#tsStart');
  const ests = await runTest(p1, 6, async () => {
    assert.equal(await p1.locator('#ptHint').count(), 0, 'без подсказок'); assert.equal(await p1.locator('#ptBack').count(), 0);
    assert.match(await p1.textContent('#tsNo'), /Есеп 1 \/ 12/); assert.match(await p1.textContent('#tsLeft'), /Қалды (9:5\d|10:00)/);
    assert.equal(await p1.locator('.ts-bar i').count(), 12);
    await noHScroll(p1, 'тест 1920');
  });
  assert.ok(ests[5] > 1100 && ests[11] < ests[5], `уровень растёт после верных и падает после ошибок: ${ests.map(Math.round).join(',')}`);
  ok(`тест: 12 задач без подсказок, таймер, полоса тем; оценка подстраивается (${ests.map(Math.round).join(' → ')})`);
  const h1 = await p1.evaluate(() => JSON.parse(localStorage.getItem('tb-ts')));
  assert.equal(h1.length, 1); assert.equal(h1[0].n, 6); assert.equal(h1[0].m, 12); assert.equal(Object.keys(h1[0].th).length, 12);
  assert.match(await p1.textContent('.ts-num'), /^≈\d+$/); assert.match(await p1.textContent('.ts-hero'), /Бұл сенің алғашқы тестің/);
  assert.equal(await p1.locator('.ts-th .ts-bad').count(), 6); assert.equal(await p1.locator('.ts-th .ts-ok').count(), 6);
  assert.match(await p1.textContent('.ts-th .ts-bad'), /^дәлдік \d+%$/);
  assert.ok(await p1.locator('.pz-rec [data-set]').count() >= 2, 'рекомендованные наборы');
  await noHScroll(p1, 'отчёт 1920');
  ok('отчёт: уровень, слабые и сильные темы с точностью, 2–3 набора, сохранён в истории');

  /* второй тест: изменение уровня, прерывание не сохраняется */
  await p1.click('#tsAgain');
  await runTest(p1, 12);
  assert.match(await p1.textContent('.ts-hero'), /Өткен тестпен салыстырғанда \+\d+/);
  assert.equal(await p1.locator('.ts-hist li').count(), 2);
  assert.equal(await p1.locator('.ts-hero .pz-delta.up').count(), 1, 'изменение уровня со стрелкой'); assert.equal(await p1.locator('.ts-hero .pz-chart circle').count(), 2, 'график по двум тестам');
  assert.ok(await p1.locator('.ts-th .pz-bar').count() >= 1, 'темы полосками');
  ok('второй тест: «Өткен тестпен салыстырғанда +N», в истории 2 теста');
  await p1.click('#tsAgain'); await phase(p1, 'play');
  await p1.click('#tsQuit'); await p1.click('#tsQuitYes'); await p1.waitForSelector('#tsStart');
  assert.equal((await p1.evaluate(() => JSON.parse(localStorage.getItem('tb-ts')))).length, 2, 'прерванный тест не сохраняется');
  ok('«Тестті тоқтату» → подтверждение → результат не сохраняется');
  await p1.click('#nav [data-v=trainer]'); await p1.waitForSelector('.pz-dash');
  assert.match(await p1.textContent('.hm-tile[data-tile=test] small'), /^≈\d+ · /);   /* v2: уровень — на плитке «Талдау» и в шапке телефона */
  assert.match(await p1.textContent('[data-tile=test] small'), /Соңғы тест: \d\d\.\d\d\.\d{4}/);
  ok('главный экран: уровень из последнего теста');
  await p1.click('[data-tile=test]'); await p1.click('.ts-hist [data-rep="0"]'); await p1.waitForSelector('.ts-rep');
  assert.match(await p1.textContent('.ts-hero'), /Бұл сенің алғашқы тестің/);
  ok('история: открывается старый отчёт');
  await c1.close();

  /* ---- 2. телефон 360: ошибка — правильный ход словами ---- */
  const [c2, p2] = await mk(360, 740);
  await p2.click('.hm-tile[data-tile=test]'); await p2.click('#tsStart');
  await fail(p2);
  assert.match(await p2.textContent('#msg'), /^Қате\. Дұрыс жүріс — (пешка|ат|піл|тура|уәзір|патша|қысқа рокировка|ұзын рокировка)/);
  assert.ok(!/[KQRBN][a-h]?x?[a-h][1-8]/.test(await p2.textContent('#msg')), 'без нотации');
  await noHScroll(p2, 'тест 360');
  ok('360 px: ошибка в тесте — «Қате. Дұрыс жүріс — …» словами, без горизонтальной прокрутки');
  await c2.close();

  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join(' | '));
  ok('в консоли нет ошибок');
  await browser.close();
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
