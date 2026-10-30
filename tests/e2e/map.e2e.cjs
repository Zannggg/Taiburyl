/* Карта: при любой прокрутке (от начала до конца) ничто видимое не обрезается краями карты (аулы, бонусы, декор, персонажи, облачка, лента аула),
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
      if(w>0&&h>0&&w*h>0.2*Math.min(a.width*a.height,b.width*b.height))clipped.push('overlap '+(boxes[i].e.dataset.aul??boxes[i].e.dataset.bonus)+'&'+(boxes[j].e.dataset.aul??boxes[j].e.dataset.bonus));}
    return { clipped, full };
  });
}

(async () => {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP taiburyl.com 127.0.0.1'] });
  const errors = [];
  /* ---- 1. ничего не обрезается при прокрутке ---- */
  for (const [name, w, h] of [['390', 390, 844], ['1440', 1440, 900]]) for (const done of [0, 3, 6, 12]) {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
    await ctx.addInitScript((d) => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); if (d.length) localStorage.setItem('tb-prog', JSON.stringify({ done: d })); }, IDS.slice(0, done));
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
      await ctx.addInitScript((d) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); if (d.length) localStorage.setItem('tb-prog', JSON.stringify({ done: d })); } }, done);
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
  assert.deepEqual(errors, [], errors.join('\n'));
  ok('нет ошибок в консоли');
  await browser.close();
  console.log(`\nвсе проверки пройдены: ${n}`);
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
