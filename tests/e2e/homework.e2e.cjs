/* Группа «играющих» и домашние задания: учитель создаёт группу с треком «Ойыншылар», задаёт задание (тема, уровень, 5 задач, срок);
   ребёнок входит по коду, видит только тренажёр и «Тапсырма» сверху, решает задачи (с ошибкой и подсказкой); учитель видит в кабинете
   решено/всего, ошибки, подсказки; режим класса с задачей на большом экране и звёздочкой; группа «Бастаушылар» по-прежнему с картой.
   Нужен бэкенд с миграциями 0001–0004: sh deploy.sh && npx wrangler d1 migrations apply taiburyl --local --persist-to .e2e-state
                 npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1   (в другом окне)
                 node tests/e2e/homework.e2e.cjs     (BASE=http://127.0.0.1:8788) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const rnd = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h, init) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, extraHTTPHeaders: { 'cf-connecting-ip': rnd() } });
    await ctx.addInitScript((i) => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); if (i) Object.entries(i).forEach(([k, v]) => localStorage.setItem(k, v)); } }, init || null);
    const p = await ctx.newPage(); const reqs = [];
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message)); p.on('request', (r) => reqs.push(r.url()));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview, .pz-dash');
    return [ctx, p, reqs];
  };
  const gate = async (p) => { await p.waitForSelector('#fbov #fbAns'); const m = (await p.textContent('.fb-sum')).match(/(\d+) × (\d+)/); await p.fill('#fbAns', String(+m[1] * +m[2])); await p.press('#fbAns', 'Enter'); };
  const settings = async (p, phone) => { await p.click(phone ? '#sndBtnM' : '#sndBtn'); await p.waitForSelector('#sndp [data-space]'); };
  const addKid = async (p, nick, av) => { await p.fill('form[data-form=addKid] input[name=nick]', nick); await p.click(`form[data-form=addKid] [data-av=${av}]`); await p.click('form[data-form=addKid] button[type=submit]'); await p.waitForFunction((x) => [...document.querySelectorAll('.sp-kid b')].some((e) => e.textContent === x), nick); };
  const dbg = (p) => p.evaluate(() => window.TBTrainer.debug());
  const phase = (p, ph) => p.waitForFunction((x) => { const d = window.TBTrainer.debug(); return d && d.phase === x; }, ph, { timeout: 20000 });
  const tap = async (p, sq) => { const d = await dbg(p); let c = sq.charCodeAt(0) - 97, r = 8 - +sq[1]; if (d.flip) { c = 7 - c; r = 7 - r; } await p.click(`#scene .gc[data-c="${c}"][data-r="${r}"]`, { force: true }); };
  const play = async (p, u) => { await tap(p, u.slice(0, 2)); await tap(p, u.slice(2, 4)); };
  const solve = async (p) => {
    for (;;) {
      const d = await dbg(p); if (d.phase === 'done') return;
      await phase(p, 'play'); const e = await dbg(p); await play(p, e.moves[e.idx]);
      await p.waitForFunction((i) => { const x = window.TBTrainer.debug(); return x.phase === 'done' || (x.phase === 'play' && x.idx > i); }, e.idx, { timeout: 15000 });
    }
  };
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}px`); };

  /* ---- 1. учитель (1920×1080): группа «Ойыншылар» ---- */
  const [tctx, t] = await mk(1920, 1080);
  await settings(t, false); await t.click('#sndp [data-space=teacher]'); await gate(t); await t.waitForSelector('.sp-choices');
  await t.click('[data-act=toCreateG]'); await t.waitForSelector('[data-act=track]');
  assert.deepEqual(await t.$$eval('[data-act=track]', (a) => a.map((e) => e.textContent)), ['Бастаушылар (ертегілер)', 'Ойыншылар (есептер)']);
  assert.equal(await t.getAttribute('[data-act=track][data-track=tales]', 'aria-checked'), 'true', 'по умолчанию «Бастаушылар»');
  await t.fill('input[name=name]', 'Шахмат клубы'); await t.click('[data-act=track][data-track=puzzles]'); await t.click('form[data-form=create] button[type=submit]');
  await t.waitForSelector('#spKey'); const code = (await t.textContent('#spCode')).trim();
  await t.check('#spSaved'); await t.click('[data-act=keyNext]'); await t.waitForSelector('.sp-hwbox');
  assert.equal(await t.getAttribute('.sp-trackbox [data-track=puzzles]', 'aria-checked'), 'true');
  for (const [nick, av] of [['Алихан', 'at'], ['Дана', 'tura']]) await addKid(t, nick, av);
  ok('группа создана с треком «Ойыншылар»: в кабинете блок «Тапсырма»');

  await t.click('[data-act=hwNew]'); await t.waitForSelector('form[data-form=hw]');
  await t.selectOption('select[name=hwTheme]', 'fork'); await t.click('[data-act=hwLv][data-v="1"]'); await t.click('[data-act=hwCnt][data-v="5"]');
  await t.click('form[data-form=hw] button[type=submit]'); await t.waitForSelector('.sp-hw');
  assert.match(await t.textContent('.sp-hw .sp-hwh b'), /Айыр \(қос шабуыл\), 1-деңгей/);
  assert.equal(await t.locator('.sp-hw .sp-hwns').count(), 2, 'у обоих детей «Әлі бастаған жоқ»');
  const hwIds = await t.evaluate(async () => { const r = await fetch('/api/space', { headers: { 'x-space-key': localStorage.getItem('tb-space-key') } }); return (await r.json()).homework[0].puzzle_ids; });
  const set = await t.evaluate(async () => (await (await fetch('/puzzles/fork-1.json')).json()).puzzles.map((p) => p[0]));
  assert.deepEqual(hwIds, set.slice(0, 5), 'в задании первые 5 задач набора');
  await noHScroll(t, 'кабинет 1920');
  ok('задание задано: тема, уровень, 5 задач, срок; в кабинете строки детей');

  /* ---- 2. ребёнок (телефон 360): вход по коду, только тренажёр, «Тапсырма» сверху ---- */
  const [dctx, d] = await mk(360, 740);
  await settings(d, true); await d.click('#sndp [data-space=join]'); await d.fill('input[name=code]', code); await d.press('input[name=code]', 'Enter');
  await d.waitForSelector('.ax-tile'); await d.click('.ax-tile:has(b:text-is("Алихан"))');
  await d.waitForSelector('.pt-hw');
  assert.equal(await d.locator('.mapview').count(), 0);
  assert.deepEqual(await d.$$eval('#bnav [data-v]', (a) => a.map((e) => e.dataset.v)), ['trainer', 'puzzles', 'adults'], 'в меню только тренажёр без игры (и вход для взрослых)');
  await settings(d, true); assert.equal(await d.locator('#sndp [data-trk]').count(), 0, 'трек в настройках не меняется'); await d.click('#sndBtnM');
  await d.evaluate(() => { location.hash = ''; }); await d.goto(BASE + '/#tasks'); await d.waitForSelector('.pz-dash');
  assert.equal(await d.locator('.mapview').count(), 0, 'прямая ссылка на задачник ведёт в тренажёр');
  await d.waitForSelector('.pt-hw');
  assert.match(await d.textContent('.pt-hw'), /Тапсырма.*Айыр \(қос шабуыл\), 1-деңгей.*Шешілді: 0\/5/s);
  await noHScroll(d, 'тренажёр ребёнка 360');
  ok('ребёнок группы: только тренажёр, карточка «Тапсырма» сверху, трек не переключается');

  await d.click('[data-hwgo]'); await phase(d, 'play');
  let z = await dbg(d); assert.equal(z.n, 5); assert.equal(z.id, hwIds[0]);
  // первая задача: одна ошибка, затем решение
  const wrong = await d.evaluate(() => { const x = window.TBTrainer.debug(), g = new window.Chess(x.fen); for (const m of g.moves({ verbose: true })) { const u = m.from + m.to; if (u !== x.moves[x.idx].slice(0, 4) && !m.promotion) { const h = new window.Chess(x.fen); h.move(m); if (!h.isGameOver()) return u; } } return null; });
  await play(d, wrong); await phase(d, 'wrong'); await d.click('#ptAgain'); await solve(d);
  // вторая: с подсказкой
  await d.click('#ptNext'); await phase(d, 'play'); z = await dbg(d); assert.equal(z.id, hwIds[1]);
  await d.click('#ptHint'); await solve(d);
  await d.click('#ptBack'); await d.waitForSelector('.pt-hw');
  assert.match(await d.textContent('.pt-hw .pt-hwn'), /Шешілді: 2\/5/);
  ok('ребёнок решает задание: 2/5 (одна задача с ошибкой, одна с подсказкой)');

  /* ---- 3. кабинет: решено/всего, ошибки, подсказки по ребёнку ---- */
  let row = null;
  for (let i = 0; i < 30 && !row; i++) {
    await t.reload(); await settings(t, false); await t.click('#sndp [data-space=teacher]'); await gate(t); await t.waitForSelector('.sp-hw');
    row = await t.evaluate(() => { const r = [...document.querySelectorAll('.sp-hw .sp-hwr[data-kid]')].find((e) => e.textContent.includes('Алихан')); const s = r && r.querySelector('.sp-hws'); return s ? [s.textContent, r.querySelector('.sp-hwe').textContent, r.querySelector('.sp-hwn').textContent] : null; });
    if (!row) await t.waitForTimeout(300);
  }
  assert.deepEqual(row, ['2/5', '1', '1']);
  assert.match(await t.textContent('.sp-hwbox'), /Әлсіз тақырыптар.*Дерек әзірге аз/s, 'данных мало для слабых тем');
  ok('кабинет: Алихан 2/5, ошибок 1, подсказок 1; Дана не начинала');

  /* ---- 4. режим класса: задача на большом экране, звёздочка ---- */
  await t.click('[data-act=classStart]'); await t.waitForSelector('[data-act=classPz]');
  assert.equal(await t.textContent('.sp h1'), 'Қай тақырыптан бастаймыз?');
  await t.click('[data-act=classPz][data-set="pin-1"]'); await phase(t, 'play');
  assert.ok(await t.evaluate(() => document.documentElement.classList.contains('classmode')));
  const b = await t.evaluate(() => { const r = document.querySelector('#scene svg').getBoundingClientRect(); return [r.width, r.bottom, innerHeight]; });
  assert.ok(b[0] >= 700 && b[1] <= b[2] + 1, 'доска крупная и помещается: ' + b.join(','));
  await solve(t); await t.waitForSelector('#clsstars:not([hidden]) .cls-kid');
  await t.click('#clsstars .cls-kid:has(span:text-is("Дана"))'); await t.waitForSelector('#clsstars[hidden]', { state: 'attached' });
  await t.click('#clsbar [data-c=next]'); await phase(t, 'play'); assert.equal((await dbg(t)).i, 1);
  await t.click('#clsbar [data-c=finish]'); await t.waitForSelector('#clsdone'); await t.click('#clsdone [data-c=cab]'); await t.waitForSelector('.sp-hwbox');
  assert.match(await t.textContent('.sp-kid:has(b:text-is("Дана"))'), /Жұлдыз: 1/);
  ok('режим класса: задача на экране, звёздочка Дане, «Келесі», завершение, возврат в кабинет');

  /* ---- 5. смена трека в кабинете → у ребёнка снова карта; группа «сказки» не задета ---- */
  await t.click('.sp-trackbox [data-track=tales]'); await t.waitForFunction(() => !document.querySelector('.sp-hwbox'));
  await d.reload(); await d.waitForSelector('.mapview', { timeout: 15000 });
  assert.equal(await d.evaluate(() => localStorage.getItem('tb-track')), null, 'выбор трека устройства не тронут');
  ok('учитель переключил группу на «Бастаушылар»: у ребёнка после обновления карта');
  await dctx.close(); await tctx.close();

  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join(' | '));
  ok('в консоли нет ошибок');
  await browser.close();
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
