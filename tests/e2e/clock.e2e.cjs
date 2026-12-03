/* Часы и контроль времени в «Ойын / Игра» + окно разбора. Время подделано (page.clock): часы считают по performance.now().
   Вдвоём: выбор контроля до первого хода, запуск после хода белых, добавка, < 10 с — красные с десятыми, пауза, флажок
   (победа соперника; у соперника только король — ничья), итог и часы в разборе. С ботом: выбор в настройке, часы бота
   стоят, пока вкладка скрыта. Поворот 390×844 → 844×390 не сбивает время. Разбор: список ходов не скруглён в «пилюлю»,
   номер первого хода виден, шкала оценки вплотную к доске. kk/ru, 390/768/1280, светлая и тёмная тема, без гориз. прокрутки.
   Запуск: sh deploy.sh && (python3 -m http.server 8765 --directory deploy &) && BASE=http://127.0.0.1:8765 node tests/e2e/clock.e2e.cjs
   (умеет Preview: BASE=https://…pages.dev) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || `http://127.0.0.1:${process.env.PORT || '8765'}`;
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h, { lang = 'kz', th = 'light', track = 'puzzles', fake = true } = {}) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
    await ctx.addInitScript(([lang, th, track]) => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1');
      localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); localStorage.setItem('tb-track', track); localStorage.setItem('tb-pzth', th); localStorage.setItem('tb-lang', lang); } }, [lang, th, track]);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    if (fake) await p.clock.install();
    await p.goto(BASE + '/#play');
    await p.waitForSelector('#plFlip', { timeout: 15000 });
    if (fake) await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));   /* дальше время идёт только через runFor */
    return [ctx, p, phone];
  };
  const dbg = (p) => p.evaluate(() => window.TBPlay.debug());
  const tap = async (p, s, flip = false) => { let c = s.charCodeAt(0) - 97, r = 8 - +s[1]; if (flip) { c = 7 - c; r = 7 - r; } await p.click(`#scene .gc[data-c="${c}"][data-r="${r}"]`, { force: true }); };
  const mv = async (p, u, flip) => { await tap(p, u.slice(0, 2), flip); await tap(p, u.slice(2, 4), flip); };
  const clkTxt = (p, id) => p.textContent(`#${id} .clk-t`);
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}`); };
  const tick = (p, ms) => p.clock.runFor(ms);

  /* ---- 1. вдвоём, 1280, kk: выбор, запуск, добавка, десятые, флажок ---- */
  {
    const [ctx, p] = await mk(1280, 800);
    const keys = await p.$$eval('[data-tc]', (a) => a.map((b) => b.textContent.trim()));
    assert.deepEqual(keys, ['Сағатсыз', '1+0', '3+2', '5+0', '10+0', '15+10', '30+0', 'Өз уақытым']);
    assert.equal(await p.getAttribute('[data-tc=none]', 'aria-pressed'), 'true');
    assert.ok(await p.isHidden('#clkTop') && await p.isHidden('#clkBot'));
    assert.ok(await p.isVisible('#plUndo'), 'без часов «қайтару» есть');
    ok('вдвоём: 8 вариантов контроля, по умолчанию без часов, часов не видно');

    await p.click('[data-tc="3+2"]');
    assert.equal(await clkTxt(p, 'clkTop'), '3:00'); assert.equal(await clkTxt(p, 'clkBot'), '3:00');
    assert.equal(await p.textContent('#clkTop .clk-n'), 'Қаралар'); assert.equal(await p.textContent('#clkBot .clk-n'), 'Ақтар');
    assert.equal(await p.locator('.clk.on').count(), 0, 'до первого хода часы стоят');
    await tick(p, 5000); assert.equal(await clkTxt(p, 'clkBot'), '3:00');
    ok('3+2: часы над (қаралар) и под (ақтар) доской, до первого хода стоят');

    await mv(p, 'e2e4'); await tick(p, 100);
    assert.ok(await p.isHidden('[data-tc]'), 'после первого хода выбор скрыт');
    assert.ok(await p.isHidden('#plUndo'), 'с часами ход не отменяется');
    assert.match(await p.getAttribute('#clkTop', 'class'), /\bon\b/); assert.doesNotMatch(await p.getAttribute('#clkBot', 'class'), /\bon\b/);
    await tick(p, 3900); await mv(p, 'e7e5'); await tick(p, 50);
    let d = await dbg(p);
    assert.equal(d.clk.log.length, 2); assert.equal(d.clk.log[0], 180000);
    assert.equal(d.clk.log[1], 178000, 'қаралар: 3:00 − 4 с + 2 с');
    assert.equal(await clkTxt(p, 'clkTop'), '2:58');
    assert.match(await p.getAttribute('#clkBot', 'class'), /\bon\b/);
    ok('после хода белых пошли часы чёрных; добавка 2 с за ход, подсветка у ходящих');

    await p.click('#plPause'); d = await dbg(p); assert.ok(d.clk.paused);
    const before = d.clk.w; await tick(p, 30000); d = await dbg(p);
    assert.equal(d.clk.w, before, 'на паузе время не идёт');
    assert.equal(await p.textContent('#msg'), 'Үзіліс. Сағат тоқтап тұр.');
    await mv(p, 'g1f3'); d = await dbg(p); assert.equal(d.hist.length, 2, 'на паузе ходить нельзя');
    await p.click('#plPause'); await tick(p, 1000); d = await dbg(p); assert.ok(!d.clk.paused && d.clk.w < before);
    ok('«Үзіліс»: часы стоят, доска не отвечает; «Жалғастыру» — время пошло');

    await tick(p, d.clk.w - 9500);
    const t9 = await clkTxt(p, 'clkBot');
    assert.match(t9, /^0:09\.\d$/, `десятые: ${t9}`);
    assert.match(await p.getAttribute('#clkBot', 'class'), /\blow\b/);
    const red = await p.$eval('#clkBot', (e) => getComputedStyle(e).backgroundColor);
    assert.notEqual(red, await p.$eval('#clkTop', (e) => getComputedStyle(e).backgroundColor));
    ok(`< 10 с: ${t9}, часы красные`);

    await tick(p, 10000); await tick(p, 600);
    d = await dbg(p);
    assert.deepEqual(d.res, { by: 'time', loser: 'w', winner: 'b', draw: false });
    await p.waitForSelector('#plh');
    assert.equal(await p.textContent('#msg'), 'Ақтардың уақыты бітті. Қаралар жеңді.');
    assert.equal(await clkTxt(p, 'clkBot'), '0:00.0');
    await mv(p, 'd2d4'); assert.equal((await dbg(p)).hist.length, 2, 'после флажка ходить нельзя');
    ok('флажок: ақтардың уақыты бітті — қаралар жеңді, окно итога');

    /* разбор: итог и часы сохранены */
    await p.clock.resume();
    await p.click((await p.isVisible('#plRevO')) ? '#plRevO' : '#plRev'); await p.click('[data-rs=w]'); await p.click('[data-d="10"]'); await p.click('#rvGo');
    await p.waitForSelector('#rvAll', { timeout: 60000 });
    assert.match(await p.textContent('#rvRes'), /Нәтиже: Ақтардың уақыты бітті\. Қаралар жеңді\. · ⏱ 3\+2/);
    assert.ok(await p.isHidden('#clkTop'), 'в разборе часов над доской нет');
    await p.click('#rvAll'); await p.waitForSelector('.rvm');
    await p.click('.rvm[data-k="1"]');
    assert.match(await p.textContent('#rvDet'), /Жүрістен кейін сағатта: 2:58/);
    ok('разбор: «Нәтиже: … · 3+2», у хода — остаток на часах');

    /* список ходов: не «пилюля», «1.» внутри видимой области; шкала оценки вплотную к доске */
    const L = await p.evaluate(() => {
      const l = document.getElementById('rvList'), n1 = l.querySelector('.rvn'), a = l.getBoundingClientRect(), b = n1.getBoundingClientRect();
      const sv = document.querySelector('#scene svg'), vb = sv.viewBox.baseVal, ev = document.querySelector('#evb rect');
      return { rad: parseFloat(getComputedStyle(l).borderTopLeftRadius), inside: b.left >= a.left + 2 && b.top >= a.top, n1: n1.textContent,
        gap: 396 - (+ev.getAttribute('x') + +ev.getAttribute('width')), vbx: vb.x, ratio: sv.getBoundingClientRect().width / sv.getBoundingClientRect().height };
    });
    assert.ok(L.rad <= 16, `скругление списка ${L.rad}`); assert.ok(L.inside); assert.equal(L.n1, '1.');
    assert.ok(L.gap >= 0 && L.gap <= 4, `зазор шкалы ${L.gap}`); assert.ok(Math.abs(L.ratio - 402 / 384) < 0.02, `пропорции ${L.ratio}`);
    ok(`разбор: список скруглён на ${L.rad}px, «1.» видно, шкала оценки в ${L.gap} от доски`);
    await noHScroll(p, '1280 разбор');
    await ctx.close();
  }

  /* ---- 2. ничья по времени: у соперника только король ---- */
  {
    const [ctx, p] = await mk(768, 1024, { lang: 'ru', th: 'dark' });
    assert.equal(await p.textContent('[data-tc=none]'), 'Без часов');
    await p.click('[data-tc="1+0"]');
    await p.evaluate(() => window.TBPlay.load('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'));
    await mv(p, 'e2e3'); await mv(p, 'e8d7');   /* теперь идут часы белых */
    await tick(p, 61000); await tick(p, 600);
    const d = await dbg(p);
    assert.deepEqual(d.res, { by: 'time', loser: 'w', winner: null, draw: true });
    assert.equal(await p.textContent('#msg'), 'У белых кончилось время, но у чёрных только король — ничья.');
    ok('ru, 768, тёмная: флажок при голом короле соперника — ничья');
    await p.click('#plClose');
    await p.click('#plNew'); assert.equal(await p.getAttribute('[data-tc="1+0"]', 'aria-pressed'), 'true', 'выбор запомнился');
    assert.equal(await clkTxt(p, 'clkBot'), '1:00');
    await noHScroll(p, '768');
    await ctx.close();
  }

  /* ---- 3. своё время ---- */
  {
    const [ctx, p] = await mk(1280, 800, { lang: 'ru' });
    await p.click('[data-tc=c]');
    await p.fill('#tcMin', '0'); await p.dispatchEvent('#tcMin', 'change');
    assert.ok(await p.isVisible('#tcBad'));
    await p.fill('#tcMin', '7'); await p.dispatchEvent('#tcMin', 'change');
    await p.fill('#tcInc', '3'); await p.dispatchEvent('#tcInc', 'change');
    assert.ok(await p.isHidden('#tcBad'));
    assert.equal(await clkTxt(p, 'clkTop'), '7:00');
    await mv(p, 'e2e4'); await tick(p, 1000); await mv(p, 'e7e5');
    assert.equal((await dbg(p)).clk.log[1], 7 * 60000 - 1000 + 3000);
    ok('своё: 7 мин + 3 с, неверный ввод подсказывается');
    await ctx.close();
  }

  /* ---- 4. с ботом, 390: выбор в настройке, часы бота стоят, пока вкладка скрыта; поворот экрана ---- */
  {
    const [ctx, p] = await mk(390, 844);
    await p.click('[data-pm=bot]');
    assert.equal(await p.locator('[data-tc]').count(), 8);
    await p.click('[data-b=l1]'); await p.click('[data-pc=w]'); await p.click('[data-tc="5+0"]'); await p.click('#plGo');
    assert.equal(await clkTxt(p, 'clkBot'), '5:00'); assert.equal(await p.textContent('#clkBot .clk-n'), 'Ақтар');
    await noHScroll(p, '390 игра');
    await mv(p, 'e2e4');
    let d = await dbg(p); assert.equal(d.clk.run, 'b');
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await tick(p, 20000); d = await dbg(p);
    assert.ok(d.clk.paused && d.clk.b > 299000, `скрытая вкладка: бот ${d.clk.b}`);
    assert.equal(d.hist.length, 1, 'бот не ходит в фоне');
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    await tick(p, 1500); d = await dbg(p);
    assert.equal(d.hist.length, 2, 'бот сходил'); assert.ok(d.clk.b > 298000 && d.clk.b <= 300000, `бот потратил ${300000 - d.clk.b} мс`);
    assert.equal(d.clk.run, 'w');
    ok('бот: 5+0 из настройки; вкладка скрыта — часы бота стоят, бот ходит после возврата');

    await tick(p, 2000);
    const a = await dbg(p), h0 = await p.$eval('#clkBot', (e) => e.getBoundingClientRect().height);
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(50);
    const b = await dbg(p), h1 = await p.$eval('#clkBot', (e) => e.getBoundingClientRect().height);
    assert.equal(a.clk.w, b.clk.w, 'поворот не меняет время'); assert.equal(h0, h1);
    assert.ok(await p.isVisible('#clkTop') && await p.isVisible('#clkBot'));
    await p.setViewportSize({ width: 390, height: 844 });
    assert.equal((await dbg(p)).clk.w, a.clk.w);
    ok('поворот 390×844 ↔ 844×390: время то же, часы на месте той же высоты');
    await ctx.close();
  }

  /* ---- 5. разбор без часов: тёмная, 390, ru; трек сказок: часы над и под доской ---- */
  for (const [w, h, th] of [[390, 844, 'dark'], [1280, 800, 'dark']]) {
    const [ctx, p] = await mk(w, h, { lang: 'ru', th, fake: false });
    for (const u of ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']) await mv(p, u);
    await p.waitForSelector('#plRevO'); await p.click('#plRevO'); await p.click('[data-rs=w]'); await p.click('[data-d="10"]'); await p.click('#rvGo');
    await p.waitForSelector('#rvAll', { timeout: 60000 });
    assert.match(await p.textContent('#rvRes'), /^Итог: Мат! Победили белые$/);
    await p.click('#rvAll'); await p.waitForSelector('.rvn');
    const r = await p.evaluate(() => { const l = document.getElementById('rvList'), a = l.getBoundingClientRect(), b = l.querySelector('.rvn').getBoundingClientRect(); return { rad: parseFloat(getComputedStyle(l).borderTopLeftRadius), inside: b.left >= a.left + 2 }; });
    assert.ok(r.rad <= 16 && r.inside, JSON.stringify(r));
    await noHScroll(p, `${w} разбор`);
    ok(`${w}, ${th}, ru: разбор без часов — «Итог: Мат!…», список ходов не обрезан`);
    await ctx.close();
  }
  {
    const [ctx, p] = await mk(1280, 800, { track: 'tales' });
    await p.click('[data-tc="10+0"]');
    const g = await p.evaluate(() => { const s = document.querySelector('#scene svg').getBoundingClientRect(), t = document.getElementById('clkTop').getBoundingClientRect(), b = document.getElementById('clkBot').getBoundingClientRect(); return { top: t.bottom <= s.top + 1, bot: b.top >= s.bottom - 1, vis: t.height > 30 && b.height > 30 && b.bottom <= innerHeight + 400 }; });
    assert.ok(g.top && g.bot && g.vis, JSON.stringify(g));
    await noHScroll(p, 'сказки');
    ok('трек сказок: часы над и под доской');
    await ctx.close();
  }

  await browser.close();
  assert.deepEqual(errors, []);
  ok('без ошибок в консоли');
})().catch((e) => { console.error(e); process.exit(1); });
