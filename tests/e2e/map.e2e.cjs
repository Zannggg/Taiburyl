/* v2: эти проверки — для прежней карты в перспективе, она включается флагом tb-map3d = 1 (по умолчанию — карта-степь v2, kidsmap.e2e.cjs).
 Карта: при любой прокрутке (от начала до конца) ничто видимое не обрезается краями карты (аулы, бонусы, декор, персонажи, облачка, лента аула),
   каждый аул целиком виден хотя бы в одном положении. Дальше: последовательное открытие аулов (карта, список, тұмары, прямая ссылка).
   Запуск: sh deploy.sh && (cd deploy && python3 -m http.server 8765) &   PORT=8765 node tests/e2e/map.e2e.cjs  (хост taiburyl.com → 127.0.0.1) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const PORT = process.env.PORT || '8765';
const BASE = process.env.BASE || `http://taiburyl.com:${PORT}`;
const IDS = ['board', 'story', 'rook', 'bishop', 'queen', 'king', 'knight', 'pawn', 'safe', 'check', 'rules', 'mates'];
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

/* что видно и обрезано: возвращает {clipped:[...], full:Set индексов аулов, видимых целиком} */
async function probe(p) {
  return p.evaluate(() => {
    const st = document.getElementById('mscene').getBoundingClientRect(), tol = 1.5;
    const vis = (e) => { const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.02; };
    const inside = (r) => r.left >= st.left - tol && r.right <= st.right + tol && r.top >= st.top - tol && r.bottom <= st.bottom + tol;
    const clipped = [], full = [];
    const sel = '.aul, .bonus, .m3-d, .chr img, .chr-ph, .chr .bub, .aul .rib, .bonus .bcap';
    document.querySelectorAll(sel).forEach((e) => {
      if (!vis(e) || (e.closest('.aul,.bonus,.chr') && !vis(e.closest('.aul,.bonus,.chr')))) return;
      const r = e.getBoundingClientRect(); if (r.width < 1) return;
      if (!inside(r)) clipped.push((e.className.baseVal ?? e.className) + ' ' + (e.dataset && (e.dataset.aul ?? e.dataset.bonus ?? '')) + ' ' + [r.left - st.left, r.top - st.top, st.right - r.right, st.bottom - r.bottom].map(Math.round).join('/'));
    });
    document.querySelectorAll('.aul').forEach((e) => { if (vis(e) && inside(e.getBoundingClientRect()) && +getComputedStyle(e).opacity > 0.3) full.push(+e.dataset.aul); });
    /* аулы и бонусы не налезают друг на друга: пересечение прямоугольников не больше 20% меньшего */
    const boxes=[...document.querySelectorAll('.aul,.bonus')].filter(vis).map((e)=>({e,r:e.getBoundingClientRect()})).filter((b)=>b.r.width>8);
    for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i].r,b=boxes[j].r;const w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
      if(w>2&&h>2)clipped.push('overlap '+(boxes[i].e.dataset.aul??boxes[i].e.dataset.bonus)+'&'+(boxes[j].e.dataset.aul??boxes[j].e.dataset.bonus));}
    /* размер: самый маленький видимый аул не меньше 48 px (телефон) / 56 px (компьютер) */
    const minW = innerWidth < 760 ? 48 : 56, vis2 = [...document.querySelectorAll('.aul')].filter((e) => vis(e) && +getComputedStyle(e).opacity > 0.3);
    vis2.forEach((e) => { const r = e.getBoundingClientRect(); if (r.width < minW - 1) clipped.push('small ' + e.dataset.aul + ' ' + Math.round(r.width)); });
    /* тропа не смещена к одному краю: центр масс видимых аулов в средних 60% ширины (юрты стоят по бокам тропы, поэтому не в центре) */
    if (vis2.length >= 3) { const cxm = vis2.reduce((a, e) => { const r = e.getBoundingClientRect(); return a + (r.left + r.width / 2 - st.left); }, 0) / vis2.length; if (cxm < st.width * 0.2 || cxm > st.width * 0.8) clipped.push('centroid ' + Math.round(cxm) + '/' + Math.round(st.width)); }
    return { clipped, full };
  });
}

(async () => {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP taiburyl.com 127.0.0.1'] });
  const errors = [];
  /* ---- 1. ничего не обрезается при прокрутке ---- */
  for (const [name, w, h] of [['390', 390, 844], ['430', 430, 932], ['1440', 1440, 900]]) for (const done of [0, 3, 6, 12]) {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
    await ctx.addInitScript((d) => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-map3d', '1'); localStorage.setItem('tb-tut', '1'); if (d.length) localStorage.setItem('tb-prog', JSON.stringify({ done: d })); }, IDS.slice(0, done));
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    await p.goto(BASE + '/'); await p.waitForSelector('#mapbox'); await p.waitForTimeout(400);
    const max = await p.evaluate(() => { const b = document.getElementById('mapbox'); return b.scrollHeight - b.clientHeight; });
    const seen = new Set(); const bad = [];
    for (let y = max; y >= 0; y -= Math.max(12, Math.round(max / 120))) {
      await p.evaluate((v) => { document.getElementById('mapbox').scrollTop = v; }, y); await p.waitForTimeout(25);
      const r = await probe(p); r.clipped.forEach((c) => bad.push(`scroll ${y}: ${c}`)); r.full.forEach((i) => seen.add(i));
    }
    assert.deepEqual(bad.slice(0, 6), [], `${name}px, пройдено ${done}: обрезано ${bad.length}`);
    assert.equal(seen.size, 12, `${name}px, пройдено ${done}: целиком виден хотя бы раз только ${[...seen].sort((a, b) => a - b)}`);
    ok(`${name}px, пройдено ${done}: ничего не обрезается, все 12 аулов видны целиком в каком-то положении`);
    await ctx.close();
  }
  /* ---- 2. последовательное открытие ---- */
  for (const [name, w, h] of [['390', 390, 844], ['1440', 1440, 900]]) {
    const phone = w < 760;
    const mk = async (done, hash) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
      await ctx.addInitScript((d) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-map3d', '1'); localStorage.setItem('tb-tut', '1'); if (d.length) localStorage.setItem('tb-prog', JSON.stringify({ done: d })); } }, done);
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
      await p.goto(BASE + '/' + (hash || '')); await p.waitForFunction(() => document.documentElement.dataset.view, null, { timeout: 8000 }); await p.waitForTimeout(500);
      return [ctx, p];
    };
    const view = (p) => p.evaluate(() => document.documentElement.dataset.view);
    const bub = (p) => p.evaluate(() => { const b = document.getElementById('gateBub'); return b && b.classList.contains('on') ? b.textContent.trim() : ''; });
    /* прогресс 0: аул 2 закрыт на карте, в списке, в тұмарах, по прямой ссылке */
    let [ctx, p] = await mk([]);
    await p.evaluate(() => document.querySelector('.aul[data-aul="1"]').click()); await p.waitForTimeout(200);
    assert.equal(await view(p), 'map'); assert.match(await bub(p), /1-ауылдан|1-й аул/); ok(`${name}px: на карте аул 2 закрыт, облачко Тайбурыла`);
    await p.click(phone ? '#pathChip' : '#toPath'); await p.locator('.pitem[data-i="1"]').click({ force: true }); await p.waitForTimeout(200);
    assert.equal(await view(p), 'path'); assert.match(await bub(p), /1-ауылдан/); ok(`${name}px: в списке «Барлық ауылдар» аул 2 закрыт`);
    await p.goto(BASE + '/#tumar'); await p.reload(); await p.waitForSelector('.tgrid'); await p.click('.tcard[data-i="1"]'); await p.waitForTimeout(200);
    assert.equal(await view(p), 'tumar'); ok(`${name}px: из «Тұмарлар» аул 2 не открывается`);
    await ctx.close();
    [ctx, p] = await mk([], '#lesson-2');
    assert.equal(await view(p), 'map'); ok(`${name}px: прямая ссылка на урок 2 при прогрессе 0 ведёт на карту`);
    await ctx.close();
    [ctx, p] = await mk([], '#lesson-1');
    assert.equal(await view(p), 'lesson'); ok(`${name}px: прямая ссылка на урок 1 открывает урок`);
    await ctx.close();
    /* прогресс 3: пройденные и текущий открыты, следующий — нет */
    [ctx, p] = await mk(IDS.slice(0, 3), '#lesson-3'); assert.equal(await view(p), 'lesson'); await ctx.close();
    [ctx, p] = await mk(IDS.slice(0, 3), '#lesson-4'); assert.equal(await view(p), 'lesson'); await ctx.close();
    [ctx, p] = await mk(IDS.slice(0, 3), '#lesson-5'); assert.equal(await view(p), 'map'); ok(`${name}px: прогресс 3 — урок 3 (пройден) и 4 (текущий) открыты, 5 закрыт`);
    await ctx.close();
    /* старый «рваный» прогресс: пройденное остаётся открытым, непройденное впереди закрыто */
    [ctx, p] = await mk(['rook'], '#lesson-3'); assert.equal(await view(p), 'lesson'); await ctx.close();
    [ctx, p] = await mk(['rook'], '#lesson-2'); assert.equal(await view(p), 'map'); await ctx.close();
    ok(`${name}px: прогресс «только ладья»: она открыта, урок 2 закрыт`);
    [ctx, p] = await mk(IDS, '#lesson-12'); assert.equal(await view(p), 'lesson'); ok(`${name}px: прогресс 12 — всё открыто`);
    await ctx.close();
  }
  /* ---- 3. телефон: у каждого прокручиваемого экрана последний элемент прокручивается над нижним меню, сверху первый не уходит под шапку ---- */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await ctx.addInitScript(() => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-map3d', '1'); localStorage.setItem('tb-tut', '1'); localStorage.setItem('tb-prog', JSON.stringify({ done: ['board', 'story', 'rook'] })); });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview');
    const check = async (label) => {
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200);
      const top = await p.evaluate(() => { const m = document.getElementById('mtop').getBoundingClientRect(), a = document.getElementById('app').getBoundingClientRect(); return { mtop: m.bottom, app: a.top }; });
      assert.ok(top.app >= top.mtop + 8, `${label}: сверху контент под шапкой (${top.app} < ${top.mtop})`);
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(250);
      const bot = await p.evaluate(() => { const nav = document.getElementById('bnav').getBoundingClientRect(); const f = document.querySelector('.foot'), a = document.getElementById('app').getBoundingClientRect(); const last = [...document.querySelectorAll('#app *')].filter((e) => e.getBoundingClientRect().height > 2).map((e) => e.getBoundingClientRect().bottom); return { nav: nav.top, app: a.bottom, foot: f ? f.getBoundingClientRect().bottom : 0, lastEl: Math.max(...last) }; });
      assert.ok(bot.lastEl <= bot.nav + 0.5 && bot.app <= bot.nav + 0.5 && bot.foot <= bot.nav + 0.5, `${label}: последний элемент закрыт нижним меню (${JSON.stringify(bot)})`);
      ok(`390px, «${label}»: последний элемент виден целиком над нижним меню, сверху есть отступ`);
    };
    await p.click('#pathChip'); await check('Барлық ауылдар');
    /* состояния в списке */
    const st = await p.evaluate(() => ({ done: document.querySelectorAll('.pitem.done .pn.ok').length, now: document.querySelectorAll('.pitem.now').length, nowGo: document.querySelectorAll('.pitem.now .pgo').length, lock: document.querySelectorAll('.pitem.lock .plk').length, tm: document.querySelectorAll('.pitem .ptm').length }));
    assert.deepEqual(st, { done: 3, now: 1, nowGo: 1, lock: 8, tm: 12 }); ok('в списке: пройденные с галочкой и тұмаром, текущий с «Бастау», закрытые с замком');
    await p.locator('.pitem.lock').first().click({ force: true }); await p.waitForTimeout(200);
    assert.match(await p.evaluate(() => document.getElementById('gateBub').textContent), /4-ауылдан/); ok('закрытый аул в списке: облачко Тайбурыла');
    await p.click('#bnav [data-v=tales]'); await check('Ертегілер');
    await p.click('#bnav [data-v=path]'); await p.click('#tumAll'); await check('Тұмарлар');   /* телефон: тұмары — кнопка «N тұмар» на карте (в шапке — переключатель режима) */
    await p.click('#bnav [data-v=play]'); await check('Ойын');
    await p.click('#altLinks [data-go=tasks]'); await check('Есептер');
    await p.click('#bnav [data-v=play]'); await p.click('#altLinks [data-go=aldar]'); await check('Алдар Көсе');
    await p.click('#bnav [data-v=path]'); await p.waitForSelector('.mapview'); await p.waitForTimeout(500);
    const mf = await p.evaluate(() => { const b = document.getElementById('mapbox'); b.scrollTop = b.scrollHeight; const nav = document.getElementById('bnav').getBoundingClientRect(), l = [...document.querySelectorAll('.m3-foot a')].map((a) => a.getBoundingClientRect()); return l.length >= 2 && l.every((r) => r.bottom <= nav.top && r.height >= 40); });
    assert.ok(mf); ok('390px, карта: ссылки подвала видны над нижним меню');
    await ctx.close();
  }
  /* ---- 4. первое открытие без перезагрузки: карта отцентрована, Тайбурыл виден и загружен ---- */
  const centroid = (p) => p.evaluate(() => { const st = document.getElementById('mscene').getBoundingClientRect(); const v = [...document.querySelectorAll('.aul')].filter((e) => getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.3); if (v.length < 2) return null; return { c: v.reduce((a, e) => { const r = e.getBoundingClientRect(); return a + r.left + r.width / 2 - st.left; }, 0) / v.length, w: st.width, n: v.length }; });
  const taiOk = (p, label) => p.evaluate(() => { const c = document.querySelector('.chr[data-ch="taiburyl"]'); if (!c) return 'нет элемента'; const cs = getComputedStyle(c); const im = c.querySelector('img'); const st = document.getElementById('mscene').getBoundingClientRect(); if (cs.visibility === 'hidden' || +cs.opacity < 0.3) return 'скрыт'; if (!im || !im.complete || im.naturalWidth <= 0) return 'не загружен'; const r = im.getBoundingClientRect(); if (r.width < 30 || r.height < 40) return 'нулевой размер ' + Math.round(r.width) + 'x' + Math.round(r.height); if (r.left < st.left - 1 || r.right > st.right + 1 || r.top < st.top - 1 || r.bottom > st.bottom + 1) return 'вне карты'; return 'ok'; });
  for (const [name, w, h] of [['1440', 1440, 900], ['390', 390, 844], ['430', 430, 932]]) {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    await p.goto(BASE + '/'); await p.waitForSelector('[data-lp="kids"]'); await p.click('[data-lp="kids"]');
    await p.waitForSelector('#tut'); await p.waitForTimeout(500);
    let c = await centroid(p);
    assert.ok(c && c.c >= c.w / 3 && c.c <= c.w * 2 / 3, `${name}px: после первого экрана карта не по центру ${JSON.stringify(c)}`);
    assert.equal(await taiOk(p), 'ok', `${name}px: Тайбурыл после первого экрана`);
    await p.click('#tutSkip'); await p.waitForTimeout(500);
    c = await centroid(p); assert.ok(c && c.c >= c.w / 3 && c.c <= c.w * 2 / 3, `${name}px: после туториала карта не по центру ${JSON.stringify(c)}`);
    assert.equal(await taiOk(p), 'ok', `${name}px: Тайбурыл после туториала`);
    await p.click(phone ? '#bnav [data-v=tales]' : '#nav [data-v=tales]'); await p.waitForTimeout(300);
    await p.click(phone ? '#bnav [data-v=path]' : '#nav [data-v=path]'); await p.waitForTimeout(600);
    c = await centroid(p); assert.ok(c && c.c >= c.w / 3 && c.c <= c.w * 2 / 3, `${name}px: после возврата на «Жол» карта не по центру ${JSON.stringify(c)}`);
    assert.equal(await taiOk(p), 'ok', `${name}px: Тайбурыл после возврата на «Жол»`);
    /* ResizeObserver: если реальная ширина контейнера меняется после первой раскладки, карта пересчитывается сама */
    await p.setViewportSize({ width: w - 160 > 320 ? w - 160 : w, height: h }); await p.waitForTimeout(500);
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(600);
    c = await centroid(p); assert.ok(c && c.c >= c.w / 3 && c.c <= c.w * 2 / 3, `${name}px: после изменения размера карта не по центру ${JSON.stringify(c)}`);
    assert.equal(await taiOk(p), 'ok', `${name}px: Тайбурыл после изменения размера`);
    ok(`${name}px: первое открытие без перезагрузки — карта по центру, Тайбурыл виден и загружен (после первого экрана, туториала и возврата на «Жол»)`);
    await ctx.close();
    /* размер персонажей в пределах (телефон 90–110 px, компьютер 140–170 px, не больше 1,5 высоты юрты текущего аула) и неподвижность в покое */
    {
      const ctx3 = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
      await ctx3.addInitScript(() => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-map3d', '1'); localStorage.setItem('tb-tut', '1'); });
      const p3 = await ctx3.newPage(); await p3.goto(BASE + '/'); await p3.waitForSelector('#mapbox'); await p3.waitForTimeout(700);
      /* прежний движок показывает персонажа после загрузки картинки: ждём события, а не фиксированное время (под нагрузкой 700 мс не хватало) */
      await p3.waitForFunction(() => { const c = document.querySelector('.chr[data-ch="taiburyl"]'); const im = c && c.querySelector('img'); return c && im && im.complete && getComputedStyle(c).visibility !== 'hidden'; }, null, { timeout: 10000 }).catch(() => {});
      const snap = () => p3.evaluate(() => [...document.querySelectorAll('.chr')].filter((e) => getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.3).map((e) => { const r = e.querySelector('img,.chr-ph').getBoundingClientRect(); return { id: e.dataset.ch, x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width), h: Math.round(r.height) }; }));
      const yurtH = await p3.evaluate(() => { const c = document.querySelector('.aul.cur .yurt'); return c ? c.getBoundingClientRect().height : 0; });
      const s1 = await snap(); await p3.waitForTimeout(3000); const s2 = await snap();
      assert.ok(s1.length >= 1 && s1.some((c) => c.id === 'taiburyl'), `${name}px: нет Тайбурыла`);
      const lo = phone ? 90 : 140, hi = phone ? 110 : 170;
      s1.forEach((c) => { assert.ok(c.h >= lo - 1 && c.h <= hi + 1, `${name}px: высота ${c.id} ${c.h} вне ${lo}–${hi}`); assert.ok(c.h <= yurtH * 1.5 + 1, `${name}px: ${c.id} ${c.h} больше 1,5 юрты (${Math.round(yurtH)})`); });
      assert.deepEqual(s2, s1, `${name}px: персонажи сдвинулись без действий пользователя`);
      ok(`${name}px: высота персонажей в пределах (${s1.map((c) => c.id + ' ' + c.h).join(', ')}), позиции неподвижны 3 с`);
      /* при прокрутке размер не меняется, ноги на уровне основания юрты своего аула */
      const dims = [];
      for (const y of [0.9, 0.6, 0.3]) { await p3.evaluate((f) => { const b = document.getElementById('mapbox'); b.scrollTop = (b.scrollHeight - b.clientHeight) * f; }, y); await p3.waitForTimeout(120); dims.push(await snap()); }
      dims.flat().filter((c) => c.id === 'taiburyl').forEach((c) => assert.equal(c.h, s1.find((q) => q.id === 'taiburyl').h, `${name}px: размер Тайбурыла меняется при прокрутке`));
      await p3.evaluate(() => { const b = document.getElementById('mapbox'); b.scrollTop = b.scrollHeight; }); await p3.waitForTimeout(150);
      const feet = await p3.evaluate(() => { const c = document.querySelector('.chr[data-ch="taiburyl"] img'), y = document.querySelector('.aul.cur .yurt'); if (!c || !y || getComputedStyle(c.closest('.chr')).visibility === 'hidden') return null; return Math.abs(c.getBoundingClientRect().bottom - y.getBoundingClientRect().bottom); });
      if (feet != null) assert.ok(feet <= 3, `${name}px: ноги Тайбурыла не на уровне основания юрты (${feet})`);
      ok(`${name}px: размер персонажей при прокрутке не меняется, ноги на уровне основания юрты`);
      await ctx3.close();
    }
    for (const done of [0, 3, 6, 12]) {
      const ctx2 = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
      await ctx2.addInitScript((d) => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-map3d', '1'); localStorage.setItem('tb-tut', '1'); if (d.length) localStorage.setItem('tb-prog', JSON.stringify({ done: d })); }, IDS.slice(0, done));
      const p2 = await ctx2.newPage(); await p2.goto(BASE + '/'); await p2.waitForSelector('#mapbox'); await p2.waitForTimeout(500);
      assert.equal(await taiOk(p2), 'ok', `${name}px, пройдено ${done}: Тайбурыл на карте`);
      await ctx2.close();
    }
    ok(`${name}px: Тайбурыл виден у текущего аула при прогрессе 0, 3, 6, 12`);
  }
  /* ---- 5. низкие экраны (Safari с панелями): текущий аул и Тайбурыл на месте ---- */
  for (const [w, h] of [[390, 560], [390, 660], [360, 520], [375, 600], [393, 700]]) for (const done of [0, 3, 12]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    await ctx.addInitScript((d) => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-map3d', '1'); localStorage.setItem('tb-tut', '1'); if (d.length) localStorage.setItem('tb-prog', JSON.stringify({ done: d })); }, IDS.slice(0, done));
    const p = await ctx.newPage(); await p.goto(BASE + '/'); await p.waitForSelector('#mapbox'); await p.waitForTimeout(500);
    const st = await p.evaluate(() => { const vis = (e) => e && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.3; const cur = document.querySelector('.aul.cur') || [...document.querySelectorAll('.aul')].pop(); const t = document.querySelector('.chr[data-ch="taiburyl"]'); return { cur: vis(document.querySelector('.aul.cur')) || document.querySelector('.aul.cur') === null, tai: vis(t), img: t && t.querySelector('img') ? Math.round(t.querySelector('img').getBoundingClientRect().height) : 0 }; });
    assert.ok(st.cur && st.tai && st.img > 60, `${w}x${h}, пройдено ${done}: текущий аул/Тайбурыл не видны ${JSON.stringify(st)}`);
    await ctx.close();
  }
  ok('низкие экраны (390x560, 390x660, 360x520, 375x600, 393x700): текущий аул и Тайбурыл на месте при прогрессе 0, 3, 12');
  assert.deepEqual(errors, [], errors.join('\n'));
  ok('нет ошибок в консоли');
  await browser.close();
  console.log(`\nвсе проверки пройдены: ${n}`);
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
