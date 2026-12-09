/* P4: раздел «Дебюттер». Список из 26 дебютов (две группы, уровни) → «Қарау» (стрелка, идея, ходы) → «Өзің ойна»: линия проходится,
   доска отвечает, 2 чистых прохождения — «Үйренілді»; ошибка — правильный ход словами, вторая ошибка — ход делается сам;
   «Есептер» — задачи дебюта в тренажёре и возврат к дебюту. 1920×1080 и 360 px, без горизонтальной прокрутки.
   Запуск: sh deploy.sh && (python3 -m http.server 8765 --directory deploy) &   BASE=http://127.0.0.1:8765 node tests/e2e/openings.e2e.cjs */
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
    return [ctx, p, phone];
  };
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}`); };
  const data = await (await fetch(BASE + '/openings/index.json')).json();
  const dbg = (p) => p.evaluate(() => window.TBOpenings.debug());
  const tap = async (p, side, sq) => { let c = sq.charCodeAt(0) - 97, r = 8 - +sq[1]; if (side === 'b') { c = 7 - c; r = 7 - r; } await p.click(`#scene .gc[data-c="${c}"][data-r="${r}"]`, { force: true }); };
  const myTurn = (p, k) => p.waitForFunction((x) => { const d = window.TBOpenings.debug(); return d && (d.phase === 'me' && d.k === x || d.phase === 'done'); }, k, { timeout: 10000 });
  const runLine = async (p, o) => {
    for (let k = o.side === 'w' ? 0 : 1; k < o.uci.length; k += 2) { await myTurn(p, k); const u = o.uci[k]; await tap(p, o.side, u.slice(0, 2)); await tap(p, o.side, u.slice(2, 4)); }
    await p.waitForFunction(() => window.TBOpenings.debug().phase === 'done', null, { timeout: 10000 });
  };

  /* ---- 1. компьютер: список, «Қарау» ---- */
  const [c1, p1] = await mk(1920, 1080);
  assert.match(await p1.textContent('[data-tile=openings] small'), /26 дебют · 0 үйренілді/);
  await p1.click('#nav [data-v=openings]'); await p1.waitForSelector('.pz-op');
  assert.equal(await p1.locator('.pz-op').count(), 26);
  assert.deepEqual(await p1.$$eval('.pz-op-sec h2', (a) => a.map((e) => e.textContent)), ['Ақтармен', 'Қаралармен']);
  assert.equal(await p1.locator('.pz-op-sec[data-side=w] .pz-op').count(), 11);
  assert.equal(await p1.locator('.pz-op-sec[data-side=b] .pz-op').count(), 15);
  assert.match(await p1.textContent('.pz-op[data-op=dragon] .pz-lv'), /Күрделі/);
  assert.match(await p1.textContent('.pz-op[data-op=london] .pz-lv'), /Бастауыш/);
  assert.equal(await p1.getAttribute('#nav [data-v=openings]', 'aria-current'), 'true');
  assert.deepEqual(await p1.$$eval('.pz-op b', (a) => a.slice(0, 3).map((e) => e.textContent)), ['Лондон жүйесі', 'Итальян партиясы', 'Шотланд партиясы']);
  assert.match(await p1.textContent('.pz-op[data-op=qgd] b'), /Уәзір гамбиті/);
  await noHScroll(p1, 'дебюты 1920');
  ok('«Дебюттер»: 26 дебютов из базы, группы «Ақтармен / Қаралармен», уровни, названия kk, пункт меню');
  await p1.click('.pz-op[data-op=italian]'); await p1.waitForSelector('.op-tabs');
  assert.match(await p1.textContent('.op-idea'), /c3 және d3 жүрістерімен/);
  assert.ok(await p1.evaluate(() => !/[KQRBN][a-h]?[1-8]?x?[a-h][1-8]/.test(document.querySelector('.op-idea').textContent)), 'в идее нет нотации');
  assert.equal(await p1.locator('#hl .op-arrow').count(), 1, 'стрелка следующего хода');
  assert.equal(await p1.locator('#pcs .pcc').count(), 32);
  const small = await p1.evaluate(() => [...document.querySelectorAll('#pcs .pcc svg > g')].filter((g) => { const b = g.getBBox(); return b.width < 15 || b.height < 15; }).length);
  assert.equal(small, 0, 'все 32 классические фигуры нарисованы (у каждой есть размер)');
  await p1.click('[data-nav="1"]'); await p1.click('[data-nav="1"]');
  assert.equal((await dbg(p1)).k, 2); assert.equal(await p1.textContent('.op-m.on'), 'e5');
  ok('«Қарау»: идея словами, линия ходов, стрелка, шаги вперёд');

  /* ---- 2. «Өзің ойна»: два чистых прохождения → «Үйренілді» ---- */
  const ita = data.openings.find((o) => o.id === 'italian');
  await p1.click('.op-tabs [data-mode=play]'); await runLine(p1, ita);
  assert.equal(await p1.textContent('#msg'), 'Жол аяқталды!'); assert.equal(await p1.textContent('#opClean'), 'Қатесіз: 1 / 2');
  await p1.click('#opAgain'); await runLine(p1, ita);
  assert.match(await p1.textContent('#msg'), /Дебют үйренілді\. 1 күннен кейін қайталаймыз\./);
  const st = await p1.evaluate(() => JSON.parse(localStorage.getItem('tb-op')).italian); assert.equal(st.L, 1); assert.equal(st.c, 2);
  assert.match(await p1.textContent('.pt-chips'), /Үйренілді/);
  ok('«Өзің ойна»: линия за белых проходится, доска отвечает; после 2 чистых — «Үйренілді», повтор через день');

  /* ---- 3. ошибка за чёрных: правильный ход словами, вторая ошибка — ход сам ---- */
  await p1.click('#opBack'); await p1.click('.pz-op[data-op=sicilian]'); await p1.click('.op-tabs [data-mode=play]');
  await myTurn(p1, 1);
  await tap(p1, 'b', 'a7'); await tap(p1, 'b', 'a6');
  assert.equal(await p1.textContent('#msg'), 'Бұл жүріс емес. Дұрысы — пешка c5-ке');
  assert.equal(await p1.locator('#hl .op-arrow').count(), 1, 'стрелка правильного хода');
  await tap(p1, 'b', 'a7'); await tap(p1, 'b', 'a6');
  await p1.waitForFunction(() => window.TBOpenings.debug().k >= 2);
  assert.equal(await p1.textContent('#msg'), 'Жүрісті өзім жасадым — қарап шығыңыз');
  ok('ошибка за чёрных: «Бұл жүріс емес. Дұрысы — пешка c5-ке», вторая ошибка — ход делается сам');

  /* ---- 4. задачи дебюта ---- */
  await p1.click('.op-tabs [data-mode=puzzles]'); await p1.click('#opPz');
  await p1.waitForFunction(() => { const d = window.TBTrainer.debug(); return d && d.phase === 'play'; }, null, { timeout: 20000 });
  assert.equal(await p1.textContent('.pt-solve h1'), 'Сицилия қорғанысы');
  assert.equal((await p1.evaluate(() => window.TBTrainer.debug())).me, 'b', 'в задаче дебюта решает сторона дебюта');
  assert.equal(await p1.getAttribute('#nav [data-v=openings]', 'aria-current'), 'true');
  await p1.click('#ptBack'); await p1.waitForSelector('.op-tabs [data-mode=puzzles][aria-selected=true]');
  ok('«Есептер»: задачи дебюта открываются в тренажёре, «←» возвращает к дебюту');
  await c1.close();

  /* ---- 5. телефон 360 ---- */
  const [c2, p2] = await mk(360, 740);
  assert.deepEqual(await p2.$$eval('#bnav [data-v]', (a) => a.map((e) => e.dataset.v)), ['trainer', 'rush', 'puzzles', 'openings', 'test']);
  await p2.click('#bnav [data-v=openings]'); await p2.waitForSelector('.pz-op'); await noHScroll(p2, 'дебюты 360');
  await p2.click('.pz-op[data-op=london]'); await p2.waitForSelector('.op-tabs'); await noHScroll(p2, 'дебют 360');
  const bx = await p2.evaluate(() => document.querySelector('#scene svg').getBoundingClientRect().width); assert.ok(bx >= 320, 'доска во всю ширину: ' + bx);
  await p2.click('.op-tabs [data-mode=repeat]'); assert.equal(await p2.locator('#opHint').count(), 0, 'в повторении нет подсказки');
  await runLine(p2, data.openings.find((o) => o.id === 'london'));
  assert.equal(await p2.textContent('#msg'), 'Жол аяқталды!');
  ok('360 px: меню с «Дебюттер», список и дебют без горизонтальной прокрутки, повторение без подсказки проходится');
  await c2.close();

  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join(' | '));
  ok('в консоли нет ошибок');
  await browser.close();
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
