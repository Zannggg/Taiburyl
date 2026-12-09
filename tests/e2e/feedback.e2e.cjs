/* Настройки, язык, отзыв: язык меняется из «Баптаулар» после первого экрана и запоминается; быстрая кнопка звука; кнопка отзыва видна на production-хосте;
   без родительской проверки окно не открывается; ссылки WhatsApp и почта верные; сайт ничего не отправляет (нет запросов к /api);
   ссылка на экране завершения 1-го и 3-го аула показывается один раз. Шапка телефона не переполняется на 360 px.
   Запуск: sh deploy.sh && (cd deploy && python3 -m http.server 8765) &   PORT=8765 node tests/e2e/feedback.e2e.cjs  (хост taiburyl.com → 127.0.0.1) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const PORT = process.env.PORT || '8765';
const BASE = process.env.BASE || `http://taiburyl.com:${PORT}`;
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const WA_KK = 'Сәлем! Тайбурыл туралы пікірім: ', WA_RU = 'Здравствуйте! Мой отзыв о Тайбурыле: ';

(async () => {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP taiburyl.com 127.0.0.1'] });
  const errors = [];
  /* app.js отдаём с одной добавленной строкой (только в тесте), чтобы вызвать настоящую complete() */
  const appJs = fs.readFileSync(__dirname + '/../../app.js', 'utf8').replace(/\nrender\(\);\n((?:if\([^\n]*\n)*)\}\)\(\);\s*$/, (m, tail) => '\nwindow.__complete=complete;render();\n' + tail + '})();');
assert.ok(appJs.includes('window.__complete'), 'тестовая подстановка не сработала');
  const mk = async (w, h, init) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
    await ctx.route('**/app.js', (r) => r.fulfill({ contentType: 'application/javascript', body: appJs }));
    await ctx.addInitScript((i) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); if (i) Object.entries(i).forEach(([k, v]) => localStorage.setItem(k, v)); } }, init || null);
    const p = await ctx.newPage(); const reqs = [];
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message)); p.on('request', (r) => reqs.push(r.url()));
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview'); await p.waitForTimeout(400);
    return [ctx, p, reqs];
  };
  for (const [name, w, h] of [['390', 390, 844], ['1440', 1440, 900]]) {
    const phone = w < 760, setBtn = phone ? '#sndBtnM' : '#sndBtn', navSel = phone ? '#bnav [data-v=path]' : '#nav [data-v=path]';
    let [ctx, p, reqs] = await mk(w, h);
    /* язык из настроек после первого экрана */
    assert.match(await p.textContent(navSel), phone ? /Жол/ : /Тайбурылдың жолы/);
    await p.click(setBtn); await p.waitForSelector('#sndp [data-lg=ru]');
    const first = await p.evaluate(() => document.querySelector('#sndp .stitch').firstElementChild.nextElementSibling.className); assert.match(first, /\blg\b/, 'язык — первой строкой');
    await p.click('#sndp [data-lg=ru]'); await p.waitForTimeout(300);
    assert.match(await p.textContent(navSel), phone ? /Путь/ : /Путь Тайбурыла/);
    assert.equal(await p.evaluate(() => localStorage.getItem('tb-lang')), 'ru'); await p.reload(); await p.waitForSelector('.mapview'); await p.waitForTimeout(300);
    assert.match(await p.textContent(navSel), phone ? /Путь/ : /Путь Тайбурыла/); ok(`${name}px: язык меняется из настроек после первого экрана и сохраняется после перезагрузки`);
    if (!phone) { await p.click('#langS [data-lg=kz]'); await p.waitForTimeout(300); assert.match(await p.textContent(navSel), /Тайбурылдың жолы/); assert.equal(await p.evaluate(() => localStorage.getItem('tb-lang')), 'kz'); ok('1440px: переключатель «Қаз | Рус» внизу левого меню работает'); }
    if (phone) { await p.click(setBtn); await p.click('#sndp [data-lg=kz]'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
    /* быстрый звук */
    const q = phone ? '#qSndM' : '#qSndBtn', l0 = await p.getAttribute(q, 'aria-label'); await p.click(q); await p.waitForTimeout(150);
    assert.notEqual(await p.getAttribute(q, 'aria-label'), l0); assert.equal(await p.evaluate(() => localStorage.getItem('tb-sound')), '1'); ok(`${name}px: быстрая кнопка звука переключает звук и подпись`);
    /* отзыв: без примера для взрослых (P4) — сразу окно с WhatsApp и почтой */
    /* телефон: в шапке место под «Балалар | Ересектер» — отзыв открывается из «Баптаулар» (строка «Пікір»); компьютер — карточка */
    const openFb = async () => { if (phone) { await p.click(setBtn); await p.click('#sndp .lnk-fb'); } else await p.click('#cardFb [data-fb]'); };
    if (phone) assert.ok(await p.isHidden('#fbBtnM'), 'на телефоне иконки отзыва в шапке нет');
    else assert.ok(await p.isVisible('#cardFb [data-fb]'));
    await p.click(setBtn); assert.ok(await p.isVisible('#sndp .lnk-fb')); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    ok(`${name}px: отзыв доступен на production-хосте (${new URL(BASE).host})`);
    const sizes = await p.evaluate((ids) => ids.map((i) => { const r = document.querySelector(i).getBoundingClientRect(); return [i, Math.round(r.width), Math.round(r.height)]; }), phone ? ['#qSndM', '#sndBtnM'] : ['#qSndBtn', '#sndBtn', '#fbBtnS']);
    sizes.forEach(([i, ww, hh]) => assert.ok(ww >= 44 && hh >= 44, `${i} ${ww}x${hh}`)); ok(`${name}px: кнопки шапки не меньше 44 px`);
    await openFb(); await p.waitForSelector('#fbov #fbWa');
    assert.equal(await p.locator('#fbAns, #axAns, .fb-sum, .ax-sum').count(), 0, 'примера для взрослых нет'); ok(`${name}px: окно отзыва открывается сразу, без примера`);
    const wa = new URL(await p.getAttribute('#fbWa', 'href')), ml = await p.getAttribute('#fbMail', 'href');
    assert.equal(wa.origin + wa.pathname, 'https://wa.me/77067037054'); assert.equal(wa.searchParams.get('text'), WA_KK);
    assert.equal(ml, 'mailto:hello@taiburyl.com?subject=' + encodeURIComponent('Тайбурыл — пікір')); ok(`${name}px: WhatsApp и почта ведут на нужный номер и адрес, текст и тема по языку (kk)`);
    await p.keyboard.press('Escape'); assert.equal(await p.locator('#fbov').count(), 0);
    await p.click(setBtn); await p.click('#sndp [data-lg=ru]'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await openFb(); await p.waitForSelector('#fbWa');
    assert.equal(new URL(await p.getAttribute('#fbWa', 'href')).searchParams.get('text'), WA_RU); assert.equal(await p.getAttribute('#fbMail', 'href'), 'mailto:hello@taiburyl.com?subject=' + encodeURIComponent('Тайбурыл — отзыв')); ok(`${name}px: на русском текст и тема русские`);
    assert.deepEqual(reqs.filter((u) => /\/api\//.test(u) || (!u.startsWith(BASE) && !/cloudflareinsights|^data:|^blob:/.test(u))), []); ok(`${name}px: ни запросов к /api, ни внешних запросов`);
    await ctx.close();
    /* настройки: порядок строк, отзыв в настройках */
    [ctx, p] = await mk(w, h); await p.click(setBtn); await p.waitForSelector('#sndp .lnk-fb');
    await p.click('#sndp .lnk-fb'); await p.waitForSelector('#fbov'); assert.equal(await p.isHidden('#sndp'), true); ok(`${name}px: строка «Пікір» в настройках открывает проверку`); await ctx.close();
  }
  /* десктоп: карточка под «Тұмарлар», иконка и переключатель внизу меню; телефон: переключателя языка в меню нет */
  {
    const [ctx, p] = await mk(1440, 900);
    const o = await p.evaluate(() => { const t = document.getElementById('cardTum').getBoundingClientRect(), f = document.getElementById('cardFb').getBoundingClientRect(); return { below: f.top >= t.bottom - 1, h: !!document.querySelector('#cardFb h2') && !!document.querySelector('#cardFb p') && document.querySelectorAll('#cardFb button').length === 1, snav: ['langS', 'fbBtnS'].every((i) => document.getElementById(i).getBoundingClientRect().height > 0) }; });
    assert.deepEqual(o, { below: true, h: true, snav: true }); ok('1440px: карточка отзыва под «Тұмарлар» (заголовок, фраза, кнопка), внизу меню иконка и «Қаз | Рус»');
    await ctx.close();
  }
  for (const w of [360, 390]) {
    const [ctx, p] = await mk(w, 800, { 'tb-streak': JSON.stringify({ last: (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(), n: 123 }), 'tb-prog': JSON.stringify({ done: ['board', 'story', 'rook', 'bishop', 'queen', 'king', 'knight', 'pawn', 'safe', 'check'] }) });
    const o = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: innerWidth, lang: getComputedStyle(document.getElementById('langS')).display, over: [...document.querySelectorAll('#mtop > *')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getBoundingClientRect()).filter((r) => r.right > innerWidth + 0.5 || r.left < -0.5).length }));
    assert.equal(o.sw, o.cw); assert.equal(o.over, 0); assert.equal(o.lang, 'none'); ok(`${w}px: шапка не переполняется (стрик 123, 10 тұмаров), горизонтальной прокрутки нет`);
    await ctx.close();
  }
  /* экран завершения: ссылка у 1-го и 3-го аула, один раз */
  {
    const [ctx, p] = await mk(1440, 900);
    const done = async (i) => { await p.evaluate((i) => window.__complete(i), i); await p.waitForTimeout(200); const has = (await p.locator('#ov .fb-done').count()) === 1; await p.evaluate(() => { document.getElementById('ovMap').click(); }); return has; };
    assert.equal(await done(1), false); ok('экран завершения 2-го аула: ссылки нет');
    assert.equal(await done(0), true); assert.equal(await p.evaluate(() => localStorage.getItem('tb-fbhint-1')), '1');
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('tb-prog')); o.done = o.done.filter((x) => x !== 'board'); localStorage.setItem('tb-prog', JSON.stringify(o)); }); await p.reload(); await p.waitForSelector('.mapview'); await p.waitForTimeout(300);
    assert.equal(await done(0), false); ok('экран завершения 1-го аула: ссылка показана один раз, повторно — нет');
    assert.equal(await done(2), true); ok('экран завершения 3-го аула: ссылка есть');
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('tb-prog')); o.done = o.done.filter((x) => x !== 'rook'); localStorage.setItem('tb-prog', JSON.stringify(o)); }); await p.reload(); await p.waitForSelector('.mapview'); await p.waitForTimeout(300);
    assert.equal(await done(2), false); ok('экран завершения 3-го аула: повторно ссылки нет');
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('tb-prog')); o.done = o.done.filter((x) => x !== 'rook'); localStorage.setItem('tb-prog', JSON.stringify(o)); localStorage.removeItem('tb-fbhint-3'); }); await p.reload(); await p.waitForSelector('.mapview'); await p.waitForTimeout(300);
    await p.evaluate(() => window.__complete(2)); await p.waitForTimeout(200);
    await p.click('#ov .fb-done'); await p.waitForSelector('#fbov #fbWa'); assert.equal(await p.locator('#fbAns, #axAns, .fb-sum, .ax-sum').count(), 0, 'примера для взрослых нет'); ok('ссылка на экране завершения открывает окно отзыва (без всплывающих окон до нажатия, без примера)');
    await ctx.close();
  }
  assert.deepEqual(errors, []); ok('нет ошибок в консоли');
  await browser.close(); console.log('все проверки пройдены: ' + n);
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
