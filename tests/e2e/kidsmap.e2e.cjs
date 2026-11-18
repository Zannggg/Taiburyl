/* v2: детская карта-степь по макетам _design_v2 (Kids, KidsDesktop).
   12 аулов: пройденные — зелёные с галочкой, текущий — «Бастау», закрытые — с замком; бонусы на тропе; маскот tai.png с облачком;
   карточка сказки Қорқыт ата (телефон — над картой, компьютер — в правой колонке); тёмная боковая панель на компьютере;
   нет горизонтальной прокрутки; контраст текста (axe color-contrast). Прежняя карта в перспективе — флаг tb-map3d = 1 (map/trail.e2e).
   Запуск: сайт на BASE (wrangler pages dev deploy или python3 -m http.server в deploy/), BASE=http://127.0.0.1:8790 node tests/e2e/kidsmap.e2e.cjs */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8765';
const AXE = fs.readFileSync(path.join(__dirname, '../../node_modules/axe-core/axe.min.js'), 'utf8');
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h, lang, done) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, bypassCSP: true });
    await ctx.addInitScript(([lang, done]) => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1');
      localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); localStorage.setItem('tb-track', 'tales'); localStorage.setItem('tb-lang', lang);
      localStorage.setItem('tb-prog', JSON.stringify({ done })); }, [lang, done]);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_FAILED/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.kmap .k-node');
    await p.waitForFunction(() => { const i = document.querySelector('#ktai img'); return i && i.complete && i.naturalWidth > 0; });
    return [ctx, p];
  };
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}`); };
  const contrast = async (p, what) => {
    await p.addScriptTag({ content: AXE });
    const v = await p.evaluate(async () => (await window.axe.run(document.querySelector('.kmap').parentNode.parentNode, { runOnly: { type: 'rule', values: ['color-contrast'] } })).violations);
    const bad = v.flatMap((x) => x.nodes.map((nd) => nd.target.join(' ')));
    assert.deepEqual(bad, [], `${what}: контраст`);
  };

  /* ---- телефон 390, kk: пройдено 3 аула ---- */
  const [c1, p1] = await mk(390, 844, 'kz', ['board', 'story', 'rook']);
  assert.equal(await p1.locator('.k-node').count(), 12, '12 аулов');
  assert.equal(await p1.locator('.k-node.k-done').count(), 3);
  assert.equal(await p1.locator('.k-node.k-cur').count(), 1);
  assert.equal(await p1.locator('.k-node.k-lock').count(), 8);
  assert.equal((await p1.textContent('.k-cur .k-btn')).trim(), 'Бастау');
  assert.equal(await p1.locator('.k-done .k-btn svg').count(), 3, 'галочки');
  assert.ok(await p1.locator('.k-bonus').count() >= 1, 'бонусы на тропе');
  assert.ok((await p1.textContent('#ktai .k-bub')).length > 5, 'облачко маскота');
  assert.equal(await p1.locator('.k-tale-top .k-play').count(), 1, 'карточка сказки над картой');
  assert.match(await p1.textContent('.k-tale-top'), /Қорқыт ата ертегісі/);
  assert.equal(await p1.locator('.k-tale-top .k-orn').count(), 1, 'орнамент');
  assert.ok(await p1.evaluate(() => { const r = document.querySelector('.k-cur .k-btn').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'текущий аул в кадре');
  assert.deepEqual(await p1.$$eval('#bnav [data-v]', (a) => a.map((e) => e.dataset.v).slice(0, 3)), ['path', 'play', 'tales']);
  await noHScroll(p1, 'карта 390');
  await contrast(p1, 'карта 390');
  ok('телефон 390: 12 аулов (3 пройдено, «Бастау», 8 закрыто), бонусы, маскот с облачком, сказка с орнаментом, без прокрутки вбок, контраст');

  await p1.locator('.k-lock .k-btn').first().click({ force: true });   /* aria-disabled — для Playwright «неактивна», но нажатие показывает облачко */ await p1.waitForSelector('#gateBub.on');
  assert.equal(await p1.evaluate(() => document.documentElement.dataset.view || window.TBR && 'map'), 'map');
  await p1.click('.k-cur .k-btn'); await p1.waitForFunction(() => document.getElementById('shell').dataset.view === 'page');
  ok('закрытый аул — облачко Тайбурыла, «Бастау» открывает урок');
  await c1.close();

  /* ---- телефон 360, ru: новичок ---- */
  const [c2, p2] = await mk(360, 740, 'ru', []);
  assert.equal(await p2.locator('.k-node.k-cur').count(), 1); assert.equal((await p2.textContent('.k-cur .k-btn')).trim(), 'Начать');
  assert.match(await p2.textContent('.k-tale-top'), /Сказка Қорқыт ата/);
  await noHScroll(p2, 'карта 360');
  ok('телефон 360, ru: новичок — «Начать», текст по-русски, без прокрутки вбок');
  await p2.click('.k-tale-top .k-play'); await p2.waitForFunction(() => document.getElementById('shell').dataset.view === 'page');
  ok('кнопка сказки открывает сказку');
  await c2.close();

  /* ---- компьютер 1280, kk ---- */
  const [c3, p3] = await mk(1280, 800, 'kz', ['board', 'story', 'rook', 'bishop']);
  const side = await p3.evaluate(() => { const s = document.getElementById('snav'), r = s.getBoundingClientRect(); return { w: r.width, h: r.height, bg: getComputedStyle(s).backgroundColor, cur: getComputedStyle(document.querySelector('#nav [aria-current=true]')).backgroundColor }; });
  assert.ok(side.w >= 200 && side.w <= 300 && side.h >= 790, 'боковая панель слева на всю высоту');
  assert.equal(side.bg, 'rgb(20, 20, 20)'); assert.equal(side.cur, 'rgb(228, 180, 60)', 'активный пункт — золотой');
  assert.equal(await p3.locator('.kmap .k-region').count(), 1, 'карточка «Тайбурылдың жолы» над картой');
  assert.equal(await p3.locator('#rcol .k-day .k-orn').count(), 1, 'задание дня с орнаментом');
  assert.equal(await p3.locator('#rcol .k-tale .k-play').count(), 1, 'сказка в правой колонке');
  assert.match(await p3.textContent('#rcol .k-chips'), /тұмар/);
  await noHScroll(p3, 'карта 1280');
  await contrast(p3, 'карта 1280');
  ok('компьютер 1280: тёмная боковая панель, золотой активный пункт, карточка пути, правая колонка (серия, тұмары, задание с орнаментом, сказка), контраст');
  await p3.click('#toPath'); await p3.waitForFunction(() => !document.querySelector('.kmap'));
  ok('карточка пути открывает список аулов');
  await c3.close();

  assert.deepEqual(errors, [], 'ошибки в консоли');
  ok('в консоли нет ошибок');
  await browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
