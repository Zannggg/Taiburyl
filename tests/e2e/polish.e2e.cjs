/* P5: обратная связь трека «Ойнай аламын». Решённая задача — звёзды и всплеск над доской; первая задача дня — «Қатарынан 1 күн!»;
   последняя задача набора — «Жиынтық аяқталды!» с итогом и кнопками «Келесі деңгей», «Қателерді қайталау», «Басқа тақырып»;
   «Қателерді қайталау» открывает только задачи, решённые не на 3 звезды. 1920×1080 и 360 px.
   Запуск: sh deploy.sh && (python3 -m http.server 8765 --directory deploy) &   BASE=http://127.0.0.1:8765 node tests/e2e/polish.e2e.cjs */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || `http://127.0.0.1:${process.env.PORT || '8765'}`;
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h, init) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
    await ctx.addInitScript((i) => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); localStorage.setItem('tb-track', 'puzzles'); Object.entries(i || {}).forEach(([k, v]) => localStorage.setItem(k, v)); } }, init || null);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.pz-dash');
    return [ctx, p, phone];
  };
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}`); };
  const dbg = (p) => p.evaluate(() => window.TBTrainer.debug());
  const phase = (p, ph) => p.waitForFunction((x) => { const d = window.TBTrainer.debug(); return d && d.phase === x; }, ph, { timeout: 20000 });
  const tap = async (p, sq) => { const d = await dbg(p); let c = sq.charCodeAt(0) - 97, r = 8 - +sq[1]; if (d.flip) { c = 7 - c; r = 7 - r; } await p.click(`#scene .gc[data-c="${c}"][data-r="${r}"]`, { force: true }); };
  const solve = async (p) => {
    for (;;) {
      const d = await dbg(p); if (d.phase === 'done') return;
      await phase(p, 'play'); const e = await dbg(p); await tap(p, e.moves[e.idx].slice(0, 2)); await tap(p, e.moves[e.idx].slice(2, 4));
      await p.waitForFunction((i) => { const x = window.TBTrainer.debug(); return x.phase === 'done' || (x.phase === 'play' && x.idx > i); }, e.idx, { timeout: 15000 });
    }
  };
  const set = (await (await fetch(BASE + '/puzzles/mateIn1-1.json')).json()).puzzles.map((x) => x[0]);

  /* ---- 1. первая задача дня: звёзды, всплеск, серия ---- */
  const [c1, p1] = await mk(1920, 1080);
  await p1.click('#nav [data-v=puzzles]'); await p1.click('.pt-lvb[data-set="mateIn1-1"]'); await solve(p1);
  await p1.waitForSelector('.pz-burst .pz-stars');
  assert.equal(await p1.locator('.pz-burst .pz-stars span.on').count(), 3, 'без ошибок и подсказок — 3 звезды');
  await p1.waitForFunction(() => /Қатарынан 1 күн!/.test(document.querySelector('.toast').textContent));
  ok('решённая задача: 3 звезды и всплеск над доской; первая задача дня — «Қатарынан 1 күн!»');
  await c1.close();

  /* ---- 2. последняя задача набора: «Жиынтық аяқталды!» ---- */
  for (const [w, h] of [[1920, 1080], [360, 780]]) {
    const pt = { 'mateIn1-1': Object.fromEntries(set.slice(1).map((id) => [id, 1])) };
    const [c2, p2, phone] = await mk(w, h, { 'tb-pt': JSON.stringify(pt), 'tb-lang': 'ru' });
    await p2.click(phone ? '#bnav [data-v=puzzles]' : '#nav [data-v=puzzles]'); await p2.click('.pt-lvb[data-set="mateIn1-1"]');
    await phase(p2, 'play');
    assert.equal((await dbg(p2)).id, set[0], 'открывается единственная нерешённая');
    await solve(p2);
    await p2.waitForSelector('.pz-setdone');
    assert.equal(await p2.textContent('.pz-setdone h2'), 'Набор пройден!');
    assert.match(await p2.textContent('.pz-setdone p'), new RegExp(`Решено: ${set.length} из ${set.length} · Без ошибок: \\d+% · ★ \\d+/${set.length * 3}`));
    assert.equal(await p2.locator('#ptLevel').count(), 1); assert.equal(await p2.locator('#sdOther').count(), 1);
    await noHScroll(p2, `набор пройден ${w}`);
    await p2.click('#sdRetry'); await phase(p2, 'play');
    assert.equal((await dbg(p2)).n, set.length - 1, '«Повторить ошибки» — задачи не на 3 звезды');
    ok(`${w}px: «Набор пройден!» — решено, без ошибок, звёзды; «Повторить ошибки» открывает ${set.length - 1} задач`);
    await c2.close();
  }

  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join(' | '));
  ok('в консоли нет ошибок');
  await browser.close();
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
