/* P4: кабинет тренера группы «играющих». У каждого ребёнка — уровень из теста (и изменение), две самые слабые темы, история тестов;
   «Топтың әлсіз тақырыптары бойынша тапсырма беру» — подтверждение и два задания по слабым темам группы в один клик;
   кабинет во взрослом стиле даже на устройстве в треке сказок; ребёнок, прошедший тест на устройстве группы, виден тренеру.
   Нужен бэкенд с миграциями 0001–0006 (BASE=http://127.0.0.1:8788). 1920×1080 и 360 px. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const rnd = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;

(async () => {
  const api = async (method, path, body, headers) => {
    const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': rnd(), ...(headers || {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json() };
  };
  const sp = (await api('POST', '/api/space', { type: 'group', name: 'Шахмат клубы', track: 'puzzles' })).data;
  const K = { 'x-space-key': sp.key };
  const a = (await api('POST', '/api/space/children', { nickname: 'Тұлпар', avatar: 'at' }, K)).data.child;
  const b = (await api('POST', '/api/space/children', { nickname: 'Аққу', avatar: 'tura' }, K)).data.child;
  await api('POST', '/api/space/children', { nickname: 'Қыран', avatar: 'at' }, K);
  await api('POST', '/api/space/children', { nickname: 'Ертіс', avatar: 'tura' }, K);
  const tok = { authorization: 'Bearer ' + (await api('POST', '/api/group/join', { code: sp.space.join_code })).data.token };
  await api('POST', '/api/group/assessment', { child_id: a.id, rating: 1100, solved: 6, total: 12, themes: { fork: 0, pin: 0, skewer: 1, mateIn1: 1 } }, tok);
  await api('POST', '/api/group/assessment', { child_id: a.id, rating: 1240, solved: 7, total: 12, themes: { fork: 0, pin: 0, skewer: 0, mateIn1: 1 } }, tok);
  await api('POST', '/api/group/assessment', { child_id: b.id, rating: 980, solved: 5, total: 12, themes: { fork: 0, backRankMate: 0, mateIn1: 1 } }, tok);
  await api('POST', '/api/group/attempt', { child_id: a.id, items: [{ puzzle_id: 'x1', theme: 'pin', level: 1, solved: true, errors: 2, hints: 0 }, { puzzle_id: 'x2', theme: 'skewer', level: 1, solved: true, errors: 0, hints: 0 }] }, tok);

  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, extraHTTPHeaders: { 'cf-connecting-ip': rnd() } });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview');
    await p.click(phone ? '#sndBtnM' : '#sndBtn'); await p.click('#sndp [data-space=teacher]'); await p.waitForSelector('[data-act=toKey]');
    await p.click('[data-act=toKey]'); await p.fill('#spKeyIn', sp.key); await p.press('#spKeyIn', 'Enter'); await p.waitForSelector('.sp-kid');
    return [ctx, p];
  };
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}`); };
  const kid = (p, nick) => p.evaluate((x) => { const e = [...document.querySelectorAll('.sp-kid')].find((k) => k.querySelector('b').textContent === x); return e ? { lv: (e.querySelector('.sp-tsl') || {}).textContent, weak: (e.querySelector('.sp-tsw') || {}).textContent || '', hist: !!e.querySelector('.sp-tsh') } : null; }, nick);

  /* ---- 0. устройство группы: ребёнок прошёл тест — отчёт уходит тренеру (очередь space.js → /api/group/assessment) ---- */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, extraHTTPHeaders: { 'cf-connecting-ip': rnd() } });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); } });
    const d = await ctx.newPage(); d.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    await d.goto(BASE + '/'); await d.waitForSelector('.mapview');
    await d.click('#sndBtnM'); await d.click('#sndp [data-space=join]'); await d.fill('input[name=code]', sp.space.join_code); await d.press('input[name=code]', 'Enter');
    await d.waitForSelector('.ax-tile'); await d.click('.ax-tile:has(b:text-is("Қыран"))'); await d.waitForSelector('.pz-dash');
    await d.evaluate(() => window.TBTrainer.extra().onAssessment({ rating: 870, solved: 4, total: 12, themes: { mateIn2: 0, hangingPiece: 0, mateIn1: 1 } }));
    let got = null;
    for (let i = 0; i < 30 && !got; i++) { got = (await api('GET', '/api/space', null, K)).data.assessments.find((x) => x.rating === 870); if (!got) await d.waitForTimeout(200); }
    assert.ok(got, 'отчёт с устройства ребёнка дошёл до кабинета');
    await ctx.close();
    ok('устройство группы: отчёт теста ребёнка уходит тренеру');
  }

  /* ---- 1. тренер 1920 (устройство в треке сказок) ---- */
  const [c1, t] = await mk(1920, 1080);
  assert.equal(await t.evaluate(() => document.documentElement.classList.contains('trk-pz')), true, 'кабинет группы «играющих» во взрослом стиле');
  assert.equal(await t.evaluate(() => localStorage.getItem('tb-track')), null, 'трек устройства не меняется');
  const ka = await kid(t, 'Тұлпар'), kb = await kid(t, 'Аққу'), ke = await kid(t, 'Қыран'), kn = await kid(t, 'Ертіс');
  assert.equal(kn.lv, 'Деңгей: Тест өтпеген'); assert.equal(kn.weak, '');
  assert.equal(ka.lv, 'Деңгей: ≈1240 (+140)'); assert.equal(ka.weak, 'Әлсіз: Байлау, Айыр (қос шабуыл)'); assert.equal(ka.hist, true);
  assert.equal(kb.lv, 'Деңгей: ≈980'); assert.match(kb.weak, /^Әлсіз: (Айыр \(қос шабуыл\)|Соңғы қатардағы мат), (Айыр \(қос шабуыл\)|Соңғы қатардағы мат)$/);
  assert.equal(ke.lv, 'Деңгей: ≈870'); assert.match(ke.weak, /^Әлсіз: /);
  await noHScroll(t, 'кабинет 1920');
  ok('кабинет: уровень и изменение, две слабые темы (сначала по тесту, точнее — по задачам), история; тест с устройства ребёнка виден');
  await t.click('[data-act=weakHw]'); await t.waitForSelector('.sp-ov [data-x=yes]');
  assert.match(await t.textContent('.sp-ov'), /Топтың әлсіз тақырыптары: Айыр \(қос шабуыл\), Байлау\. Әр тақырыптан 5 есеп, мерзімі \d\d\.\d\d\.\d{4}\. Береміз бе\?/);
  await t.click('.sp-ov [data-x=yes]'); await t.waitForFunction(() => document.querySelectorAll('.sp-hws-l .sp-hw').length === 2);
  assert.match(await t.textContent('.sp-msg'), /Тапсырма берілді/);
  const hw = (await api('GET', '/api/space', null, K)).data.homework;
  assert.deepEqual(hw.map((h) => [h.theme, h.level, h.puzzle_ids.length]).sort(), [['fork', 1, 5], ['pin', 1, 5]], 'по 5 задач, уровень по медиане группы');
  ok('«Топтың әлсіз тақырыптары бойынша тапсырма беру»: подтверждение и два задания (Айыр, Байлау) по 5 задач в один клик');
  await c1.close();

  /* ---- 2. телефон 360 ---- */
  const [c2, t2] = await mk(360, 740);
  await noHScroll(t2, 'кабинет 360');
  assert.equal((await kid(t2, 'Тұлпар')).lv, 'Деңгей: ≈1240 (+140)');
  ok('360 px: кабинет без горизонтальной прокрутки, уровни детей видны');
  await t2.click('[data-act=back]'); await t2.waitForSelector('.mapview');
  assert.equal(await t2.evaluate(() => document.documentElement.classList.contains('trk-pz')), false, 'после выхода из кабинета — снова сказки');
  ok('выход из кабинета возвращает сказочный стиль устройства');
  await c2.close();

  await api('DELETE', '/api/space', null, K);
  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join(' | '));
  ok('в консоли нет ошибок');
  await browser.close();
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
