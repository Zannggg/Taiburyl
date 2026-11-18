/* Сквозной тест: группы и семьи по ключу, режим класса, вход устройства по коду (Playwright, Chromium). Не входит в `npm test`.
   Запуск:  sh deploy.sh && npx wrangler d1 migrations apply taiburyl --local --persist-to .e2e-state
            npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1   (в другом окне)
            node tests/e2e/spaces.e2e.cjs
   Сценарий: создание группы и семьи → сохранение ключа → вход по ключу → добавление детей → режим класса (проход аула, звёздочка ребёнку,
   аул отмечен для группы) → вход устройства по коду → «Кім ойнайды?» → прогресс виден в кабинете (центр / дом).
   Отдельно: гость без группы и семьи не делает ни одного запроса к /api; геометрия на 360 px и на 1920×1080. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = process.env.BASE || 'http://127.0.0.1:8788';
let n = 0;
const ok = (m) => console.log(`ok ${++n} - ${m}`);

async function newDevice(browser, viewport = { width: 1440, height: 900 }, touch = false) {
  const ctx = await browser.newContext({ viewport, hasTouch: touch });
  await ctx.addInitScript(() => { try { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); } catch (e) {} });
  const p = await ctx.newPage();
  p.reqs = [];
  p.on('request', (r) => { if (/\/api\//.test(r.url())) p.reqs.push(r.method() + ' ' + new URL(r.url()).pathname); });
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push('PAGEERR ' + e.message));
  return { ctx, p };
}
async function openFooter(p, kind) {
  await p.locator(`[data-sp="${kind}"]:visible`).first().click();
}
async function passGate(p) {
  const t = await p.locator('.ax-sum').textContent();
  const [, a, b] = t.match(/(\d+) × (\d+)/);
  await p.fill('#axAns', String(a * b));
  await p.click('[data-form=gate] button[type=submit]');
}
async function createSpace(p, kind, name) {
  await openFooter(p, kind);
  await passGate(p);
  await p.click('[data-act=spToCreate]');
  await p.fill('#spName', name);
  await p.click('[data-form=spcreate] button[type=submit]');
  await p.waitForSelector('#spKeyV');
  const key = (await p.textContent('#spKeyV')).trim();
  const code = (await p.textContent('.sp-code')).trim();
  assert.match(key, /^TAY-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  assert.match(code, /^[2-9A-HJKMNP-Z]{6}$/);
  /* дальше не пускает без отметки «Сақтадым» */
  assert.equal(await p.locator('#spNext').isDisabled(), true, 'кнопка «Жалғастыру» доступна без отметки');
  await p.check('#spSaved');
  assert.equal(await p.locator('#spNext').isDisabled(), false);
  await p.click('#spNext');
  await p.waitForSelector('#spCodeV');
  assert.equal((await p.textContent('#spCodeV')).trim(), code);
  return { key, code };
}
async function addKid(p, nick, avatar) {
  await p.click('[data-act=spAddKid]');
  await p.fill('#spDNick', nick);
  await p.click(`[data-act=spAv][data-av=${avatar}]`);
  await p.click('#spDOk');
  await p.waitForSelector(`.sp-kid b:text-is("${nick}")`);
}
async function noHScroll(p, tag) {
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${tag}: горизонтальная прокрутка`);
}
async function minButtons(p, sel, tag) {
  const small = await p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 43.5).length, sel);
  assert.equal(small, 0, `${tag}: кнопки ниже 44 px`);
}

(async () => {
  const browser = await chromium.launch();

  /* ---------- гость: ни одного запроса к /api ---------- */
  {
    const { ctx, p } = await newDevice(browser);
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview'); await p.waitForTimeout(600);
    assert.deepEqual(p.reqs, [], 'гость сделал запросы к /api');
    assert.ok((await p.locator('[data-sp]:visible').count()) >= 3, 'в подвале нет трёх входов');
    ok('гость без группы и семьи не делает запросов к /api; в подвале «Мұғалімдерге», «Ата-аналарға», «Кодпен кіру»');
    await ctx.close();
  }

  /* ---------- учитель: группа ---------- */
  const teacher = await newDevice(browser, { width: 1440, height: 900 });
  const tp = teacher.p;
  await tp.goto(BASE + '/'); await tp.waitForSelector('.mapview');
  const g = await createSpace(tp, 'teacher', 'Жұлдызшалар');
  ok('группа создана: ключ TAY-XXXX-XXXX-XXXX, код из 6 знаков, без отметки дальше не пускает');
  assert.equal(await tp.evaluate(() => localStorage.getItem('tb-key')), g.key);
  for (const [nick, av] of [['Айдос', 'tulpar'], ['Аружан', 'uazir'], ['Ерасыл', 'at']]) await addKid(tp, nick, av);
  assert.equal(await tp.locator('.sp-kid').count(), 3);
  await tp.click('.sp-kid [data-act=spRename] >> nth=2');
  await tp.fill('#spDNick', 'Ерасыл Б'); await tp.click('#spDOk');
  await tp.waitForSelector('.sp-kid b:text-is("Ерасыл Б")');
  await tp.click('.sp-kid:has-text("Ерасыл Б") [data-act=spDelKid]'); await tp.click('#spCYes');
  await tp.waitForFunction(() => document.querySelectorAll('.sp-kid').length === 2);
  ok('дети: добавление, переименование, удаление');
  assert.ok((await tp.textContent('.ax-sec .note')).length > 0);

  /* ---------- вход по ключу на втором устройстве ---------- */
  {
    const { ctx, p } = await newDevice(browser);
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview');
    await openFooter(p, 'teacher'); await passGate(p);
    await p.click('[data-act=spToLogin]');
    await p.fill('#spKeyIn', 'TAY-AAAA-AAAA-AAAA'); await p.click('[data-form=splogin] button[type=submit]');
    await p.waitForSelector('.ax-err');
    await p.fill('#spKeyIn', g.key.toLowerCase().replace(/-/g, ' ')); await p.click('[data-form=splogin] button[type=submit]');
    await p.waitForSelector('#spCodeV');
    assert.equal((await p.textContent('#spCodeV')).trim(), g.code);
    assert.equal(await p.locator('.sp-kid').count(), 2);
    /* «Шығу»: устройство забывает ключ */
    await p.click('[data-act=spLogout]'); await p.click('#spCYes');
    await p.waitForSelector('[data-act=spToLogin]');
    assert.equal(await p.evaluate(() => localStorage.getItem('tb-key')), null);
    ok('вход по ключу (неверный ключ отклонён), «Шығу» стирает ключ с устройства');
    await ctx.close();
  }

  /* ---------- режим класса ---------- */
  const guestBefore = await tp.evaluate(() => [localStorage.getItem('tb-prog'), localStorage.getItem('tb-aul')]);
  await tp.click('[data-act=spClassPick]');
  await tp.click('[data-act=spClsSel][data-i="1"]'); /* «Шахмат даласы» (сказка) */
  await tp.click('[data-act=spClsGo]');
  await tp.waitForSelector('#clsBar');
  assert.ok(await tp.evaluate(() => document.documentElement.classList.contains('cls')));
  assert.equal(await tp.locator('.snav:visible, #mtop:visible, #bnav:visible').count(), 0, 'в режиме класса видно меню или шапка');
  const bigBar = await tp.evaluate(() => ['clsBack', 'clsNext'].map((id) => document.getElementById(id).getBoundingClientRect().height));
  assert.ok(bigBar.every((h) => h >= 60), 'кнопки «Артқа / Келесі» мелкие');
  for (let i = 0; i < 30 && !(await tp.locator('#clsDone').count()); i++) { await tp.click('#clsNext'); await tp.waitForTimeout(150); }
  await tp.waitForSelector('#clsDone');
  await tp.click('#clsStars .cls-kid >> nth=0');
  await tp.waitForSelector('#clsStars .cls-ok');
  await tp.click('#clsDoneExit');
  await tp.waitForSelector('#spCodeV');
  assert.equal(await tp.evaluate(() => document.documentElement.classList.contains('cls')), false);
  assert.ok((await tp.locator('.chip').allTextContents()).length >= 1, 'аул не отмечен для группы');
  assert.match(await tp.locator('.sp-kid').first().textContent(), /: 1/, 'звёздочка не засчитана ребёнку');
  assert.deepEqual(await tp.evaluate(() => [localStorage.getItem('tb-prog'), localStorage.getItem('tb-aul')]), guestBefore, 'режим класса записал прогресс в гостевой');
  ok('режим класса: проход аула, звёздочка ребёнку, аул отмечен для группы, гостевой прогресс не тронут');

  /* ---------- устройство ребёнка: вход по коду ---------- */
  {
    const { ctx, p } = await newDevice(browser, { width: 360, height: 740 }, true);
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview');
    await p.evaluate(() => localStorage.setItem('tb-prog', JSON.stringify({ done: ['board'], path: 1 })));
    await p.locator('[data-sp=join]:visible').first().click();
    await p.fill('#axGc', g.code.toLowerCase());
    await p.click('[data-form=gcode] button[type=submit]');
    await p.waitForSelector('.ax-tile');
    assert.equal(await p.locator('.ax-tile').count(), 2);
    await noHScroll(p, 'Кім ойнайды? 360 px');
    await minButtons(p, '.ax-tile, [data-act=gleave]', 'Кім ойнайды?');
    await p.click('.ax-tile >> nth=0');
    /* гостевой прогресс переносится только по согласию */
    await p.waitForSelector('#axTrYes');
    await p.click('#axTrNo');
    assert.ok(await p.evaluate(() => !!localStorage.getItem('tb-prog')), 'гостевой прогресс пропал');
    /* аул, пройденный классом, открыт ребёнку: проходим сказку и получаем «пройдено» в кабинете */
    await p.goto(BASE + '/#lesson-2'); await p.waitForTimeout(800);
    for (let i = 0; i < 12 && !(await p.locator('#storyDone').count()); i++) await p.click('#sNext');
    await p.click('#storyDone');
    await p.waitForSelector('#ov .ovc');
    await p.waitForTimeout(1500); /* очередь уходит на сервер */
    assert.ok(p.reqs.some((r) => r.startsWith('PUT /api/group/progress')), 'прогресс не ушёл на сервер');
    ok('устройство вошло по коду, «Кім ойнайды?», аул класса открыт, прогресс ушёл на сервер, гостевой прогресс не перенесён молча');
    /* новый заход в той же вкладке сессии: снова «Кім ойнайды?» */
    await p.evaluate(() => { sessionStorage.clear(); });
    await p.goto(BASE + '/'); await p.waitForSelector('.ax-tile');
    ok('при новом заходе устройство снова спрашивает «Кім ойнайды?»');
    await ctx.close();
  }

  /* ---------- кабинет: прогресс и «где занимались» ---------- */
  await tp.reload(); await tp.waitForTimeout(500);
  await openFooter(tp, 'teacher'); await passGate(tp);
  await tp.waitForSelector('#spCodeV');
  const kid = await tp.locator('.sp-kid').first().textContent();
  assert.match(kid, /1\/12/, 'пройденный аул не виден в кабинете');
  assert.match(kid, /орталықта/, 'не указано «в центре»');
  ok('кабинет: у ребёнка 1/12 аулов, последний вход и «орталықта»');

  /* ---------- семья ---------- */
  {
    const { ctx, p } = await newDevice(browser, { width: 360, height: 740 }, true);
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview');
    await p.evaluate(() => { const b = document.getElementById('mapbox'); if (b) b.scrollTop = b.scrollHeight; });
    const f = await createSpace(p, 'parent', 'Біздің үй');
    await noHScroll(p, 'кабинет семьи 360 px');
    assert.equal(await p.locator('[data-act=spClassPick]').count(), 0, 'в семье есть режим класса');
    for (let i = 0; i < 10; i++) await addKid(p, 'Бала' + i, 'at');
    await p.click('[data-act=spAddKid]'); await p.fill('#spDNick', 'Лишний'); await p.click('#spDOk');
    await p.waitForSelector('#spDErr:not([hidden])');
    await p.click('#spDNo');
    ok('семья: создана, режима класса нет, лимит 10 детей');
    const dev = await newDevice(browser);
    await dev.p.goto(BASE + '/'); await dev.p.waitForSelector('.mapview');
    await dev.p.locator('[data-sp=join]:visible').first().click();
    await dev.p.fill('#axGc', f.code); await dev.p.click('[data-form=gcode] button[type=submit]');
    await dev.p.waitForSelector('.ax-tile'); await dev.p.click('.ax-tile >> nth=0');
    await dev.p.waitForTimeout(800);
    await p.reload(); await p.waitForTimeout(500);
    await openFooter(p, 'parent'); await passGate(p); await p.waitForSelector('#spCodeV');
    assert.match(await p.locator('.sp-kid').first().textContent(), /үйде/, 'не указано «дома»');
    ok('семья: вход по коду, в кабинете «үйде»');
    await dev.ctx.close(); await ctx.close();
  }

  /* ---------- проектор 1920×1080 ---------- */
  {
    const { ctx, p } = await newDevice(browser, { width: 1920, height: 1080 });
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview');
    await p.evaluate((k) => localStorage.setItem('tb-key', k), g.key);
    await p.reload(); await openFooter(p, 'teacher'); await passGate(p);
    await p.click('[data-act=spClassPick]'); await p.click('[data-act=spClsSel][data-i="0"]'); await p.click('[data-act=spClsGo]');
    await p.waitForSelector('#clsBar'); await p.waitForTimeout(500);
    const m = await p.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth,
      svg: document.querySelector('.scene svg').getBoundingClientRect().width }));
    assert.ok(m.sh <= m.ih + 1 && m.sw <= 1921, `проектор: прокрутка ${JSON.stringify(m)}`);
    assert.ok(m.svg >= 900, `проектор: доска мелкая ${m.svg}`);
    ok('проектор 1920×1080: без прокрутки, доска крупная');
    await ctx.close();
  }

  assert.deepEqual(teacher.p.errors, [], teacher.p.errors.join('\n'));
  await browser.close();
  console.log(`\nвсе проверки пройдены: ${n}`);
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
