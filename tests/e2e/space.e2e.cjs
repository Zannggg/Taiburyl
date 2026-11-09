/* Группы и семьи по ключу (без аккаунта): создание → сохранение ключа → вход по ключу → дети → режим класса (проход аула, звёздочка, аул отмечен для группы)
   → вход устройства по коду → «Кім ойнайды?» → прогресс виден в кабинете (центр/дом) → перенос гостевого прогресса.
   Нужен бэкенд: sh deploy.sh && npx wrangler d1 migrations apply taiburyl --local --persist-to .e2e-state
                 npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1   (в другом окне)
                 node tests/e2e/space.e2e.cjs     (BASE=http://127.0.0.1:8788) */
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
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE }).catch(() => {});
    await ctx.addInitScript((i) => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); if (i) Object.entries(i).forEach(([k, v]) => localStorage.setItem(k, v)); } }, init || null);
    const p = await ctx.newPage(); const reqs = [];
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message)); p.on('request', (r) => reqs.push(r.url()));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview'); await p.waitForTimeout(400);
    return [ctx, p, reqs];
  };
  const gate = async (p) => { await p.waitForSelector('#fbov #fbAns'); const m = (await p.textContent('.fb-sum')).match(/(\d+) × (\d+)/); await p.fill('#fbAns', String(+m[1] * +m[2])); await p.press('#fbAns', 'Enter'); };
  const settings = async (p, phone) => { await p.click(phone ? '#sndBtnM' : '#sndBtn'); await p.waitForSelector('#sndp [data-space]'); };
  const entry = async (p, phone, kind) => { await settings(p, phone); await p.click(`#sndp [data-space=${kind}]`); };
  const kids = (p) => p.evaluate(() => [...document.querySelectorAll('.sp-kid')].map((e) => ({ nick: e.querySelector('b').textContent, text: e.querySelector('.sp-kidtx span').textContent + ' | ' + ((e.querySelector('.chip') || {}).textContent || '') })));
  const addKid = async (p, nick, av) => { await p.fill('form[data-form=addKid] input[name=nick]', nick); await p.click(`form[data-form=addKid] [data-av=${av}]`); await p.click('form[data-form=addKid] button[type=submit]'); await p.waitForFunction((x) => [...document.querySelectorAll('.sp-kid b')].some((e) => e.textContent === x), nick); };
  const createSpace = async (p, phone, kind, name) => {
    await entry(p, phone, kind); await gate(p); await p.waitForSelector('.sp-choices');
    await p.click(kind === 'teacher' ? '[data-act=toCreateG]' : '[data-act=toCreateF]'); await p.fill('input[name=name]', name); await p.press('input[name=name]', 'Enter');
    await p.waitForSelector('#spKey');
    const key = (await p.textContent('#spKey')).trim(), code = (await p.textContent('#spCode')).trim();
    assert.match(key, /^TAY-[2-9A-HJ-KM-NP-Z]{4}-[2-9A-HJ-KM-NP-Z]{4}-[2-9A-HJ-KM-NP-Z]{4}$/); assert.match(code, /^[2-9A-HJ-KM-NP-Z]{6}$/);
    assert.equal(await p.isDisabled('[data-act=keyNext]'), true, 'без отметки «Сақтадым» дальше не пускает');
    const wa = new URL(await p.getAttribute('#spWa', 'href')); assert.equal(wa.origin + wa.pathname, 'https://wa.me/'); assert.ok(wa.searchParams.get('text').includes(key));
    await p.check('#spSaved'); await p.click('[data-act=keyNext]'); await p.waitForSelector('.sp-name');
    return { key, code };
  };

  /* ---- 0. гость без группы и семьи не делает ни одного запроса к /api ---- */
  { const [ctx, p, reqs] = await mk(390, 844); await p.waitForTimeout(600); assert.deepEqual(reqs.filter((u) => /\/api\//.test(u)), []); ok('гость без группы и семьи: ни одного запроса к /api'); await ctx.close(); }

  /* ---- 1. учитель (проектор/компьютер): создание, ключ, дети ---- */
  const [tctx, t] = await mk(1920, 1080);   /* проектор: 1920×1080 */
  await entry(t, false, 'teacher');
  await t.waitForSelector('#fbov #fbAns'); assert.equal(await t.locator('.sp-choices').count(), 0, 'без родительской проверки кабинет не открывается');
  await t.fill('#fbAns', '1'); await t.press('#fbAns', 'Enter'); await t.waitForSelector('.fb-err'); await t.keyboard.press('Escape');
  ok('«Мұғалімдерге» открывается только после родительской проверки');
  const G = await createSpace(t, false, 'teacher', 'Шахмат клубы, 3-сынып');
  ok(`группа создана: ключ ${G.key.slice(0, 8)}…, код ${G.code}; «Сақтадым» обязательна; WhatsApp-ссылка без номера`);
  assert.equal(await t.evaluate(() => localStorage.getItem('tb-space-key')), G.key);
  await t.reload(); await t.waitForSelector('.mapview');
  await entry(t, false, 'teacher'); await gate(t); await t.waitForSelector('.sp-name'); assert.equal((await t.textContent('.sp-code')).trim(), G.code);
  ok('ключ запомнен на устройстве: после перезагрузки сразу кабинет (после проверки взрослого)');
  for (const [nick, av] of [['Дана', 'samuryk'], ['Нұр', 'burkit'], ['Аян', 'tulpar']]) await addKid(t, nick, av);
  assert.deepEqual((await kids(t)).map((k) => k.nick), ['Дана', 'Нұр', 'Аян']);
  await t.click('[data-kid]:has(b:text-is("Аян")) [data-act=editKid]'); await t.fill('form[data-form=editKid] input[name=nick]', 'Айдар'); await t.click('form[data-form=editKid] button[type=submit]');
  await t.waitForFunction(() => [...document.querySelectorAll('.sp-kid b')].some((e) => e.textContent === 'Айдар'));
  await addKid(t, 'Қайрат', 'at'); await t.click('[data-kid]:has(b:text-is("Қайрат")) [data-act=delKid]'); await t.click('.sp-ov [data-x=yes]');
  await t.waitForFunction(() => ![...document.querySelectorAll('.sp-kid b')].some((e) => e.textContent === 'Қайрат'));
  assert.equal((await kids(t)).length, 3); ok('дети: добавлены 3 (прозвище + аватар), переименован, лишний удалён; подсказка про прозвища есть');
  assert.ok((await t.textContent('.sp-form .note')).length > 10);
  await t.click('[data-act=copyParents]'); const copied = await t.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  if (copied) { assert.ok(copied.includes(G.code) && /taiburyl\.com/.test(copied)); ok('текст для родителей копируется одной кнопкой (с кодом группы)'); }

  /* ---- 2. режим класса: проход аула, звёздочка ребёнку, аул отмечен для группы ---- */
  await t.click('[data-act=classStart]'); await t.waitForSelector('.sp-auls');
  assert.equal(await t.getAttribute('.sp-aul.on', 'data-i'), '0', 'по умолчанию — следующий непройденный группой аул'); await t.click('[data-act=classGo]');
  await t.waitForSelector('#clsbar');
  const cm = await t.evaluate(() => ({ cls: document.documentElement.classList.contains('classmode'), snav: getComputedStyle(document.getElementById('snav')).display, mtop: getComputedStyle(document.getElementById('mtop')).display, fs: parseFloat(getComputedStyle(document.documentElement).fontSize), btn: document.querySelector('#clsbar [data-c=next]').getBoundingClientRect().height }));
  assert.ok(cm.cls && cm.snav === 'none' && cm.mtop === 'none' && cm.btn >= 56, JSON.stringify(cm)); ok('режим класса: без меню и шапки, крупные кнопки, шрифт увеличен');
  const big = await t.evaluate(() => ({ fs: parseFloat(getComputedStyle(document.documentElement).fontSize), sw: document.documentElement.scrollWidth, cw: innerWidth }));
  assert.ok(big.fs >= 20 && big.sw <= big.cw, JSON.stringify(big)); ok(`1920×1080: шрифт ${big.fs.toFixed(0)} px, без горизонтальной прокрутки`);
  for (let i = 0; i < 12 && !(await t.$('.steps button[aria-current=step]:has-text("Есептер")')); i++) { await t.click('#clsbar [data-c=next]'); await t.waitForTimeout(150); }
  await t.waitForSelector('#lpage .gc, .gc'); await t.click('.gc[data-c="4"][data-r="4"]'); await t.waitForSelector('#clsstars:not([hidden])');
  await t.click('#clsstars .cls-kid:has-text("Дана")'); await t.waitForSelector('#clsstars .cls-kid.given'); await t.waitForSelector('#clsstars', { state: 'hidden' });
  ok('после решённой задачи учитель нажимает на ребёнка у доски — тот получает звёздочку; ряд скрывается');
  await t.click('.pzn >> nth=-1'); await t.click('#clsbar [data-c=next]'); await t.waitForSelector('#clsdone');
  assert.match(await t.textContent('#clsdone'), /Жарайсыңдар!/); assert.match(await t.textContent('#clsdone'), /1\/12/); ok('аул пройден: экран «Жарайсыңдар!» с прогрессом класса 1/12');
  await t.click('#clsdone [data-c=again]'); await t.waitForSelector('#clsbar');
  for (let i = 0; i < 25 && !(await t.$('#clsdone')); i++) { await t.click('#clsbar [data-c=next]'); await t.waitForTimeout(120); }
  assert.match(await t.textContent('#clsdone'), /2\/12/); ok('второй аул (сказка) пройден листанием «Келесі»: класс 2/12');
  await t.click('#clsdone [data-c=again]'); await t.waitForSelector('#clsbar'); await t.click('#clsbar [data-c=finish]'); await t.waitForSelector('#clsdone');
  assert.match(await t.textContent('#clsdone'), /3\/12/); ok('кнопка «Аяқтау» завершает аул досрочно: класс 3/12');
  await t.click('#clsdone [data-c=cab]'); await t.waitForSelector('.sp-name');
  assert.equal(await t.evaluate(() => document.documentElement.classList.contains('classmode')), false);
  assert.equal(await t.locator('.sp-chips .chip').count(), 3); assert.match((await kids(t)).find((k) => k.nick === 'Дана').text, /Жұлдыз: 1/); ok('кабинет: аулы класса отмечены, у Даны 1 звёздочка');

  /* ---- 3. устройство ребёнка в центре (телефон 390): вход по коду → «Кім ойнайды?» → прогресс ---- */
  const [dctx, d, dreqs] = await mk(390, 844, { 'tb-prog': JSON.stringify({ done: ['board'] }) });
  await settings(d, true); await d.click('#sndp [data-space=join]'); await d.waitForSelector('form[data-form=join]');
  assert.equal(await d.locator('#fbov').count(), 0);
  await d.fill('input[name=code]', 'ZZZZZZ'); await d.press('input[name=code]', 'Enter'); await d.waitForSelector('.sp-msg.err'); ok('неверный код: сообщение, вход не открывается');
  await d.fill('input[name=code]', G.code.toLowerCase()); await d.press('input[name=code]', 'Enter');
  await d.waitForSelector('.ax-tile'); assert.equal(await d.locator('[data-act=place]').count(), 0, 'вопроса «где устройство» нет');
  assert.deepEqual(await d.$$eval('.ax-tile b', (e) => e.map((x) => x.textContent)), ['Дана', 'Нұр', 'Айдар']); ok('устройство вошло по коду группы (без вопроса про место): «Кім ойнайды?» с прозвищами и аватарами');
  await d.waitForTimeout(1500); assert.ok(dreqs.filter((u) => /\/api\/group\/me/.test(u)).length <= 2, 'экран «Кім ойнайды?» не должен опрашивать сервер в цикле');
  await d.click('.ax-tile:has(b:text-is("Нұр"))');
  await d.waitForSelector('.ov.sp-ov'); assert.match(await d.textContent('.sp-ov'), /прогресс/i); ok('при гостевом прогрессе предлагается перенос ребёнку (молча не переносится)');
  await d.click('.sp-ov [data-x=yes]'); await d.waitForTimeout(800);
  const locks = await d.evaluate(() => [...document.querySelectorAll('.aul')].map((e) => e.className.includes('lock')));
  await d.evaluate(() => { document.getElementById('mapbox').scrollTop = document.getElementById('mapbox').scrollHeight; });
  const open = await d.evaluate(() => { const o = {}; document.querySelectorAll('.aul').forEach((e) => { o[e.dataset.aul] = !e.className.includes('lock'); }); return o; });
  assert.ok(open[0] && open[1] && !open[3], JSON.stringify(open)); ok('аулы, пройденные группой в режиме класса, у ребёнка открыты (2-й), следующий закрыт');
  await d.evaluate(() => { location.hash = ''; }); await d.waitForTimeout(100);
  /* ребёнок проходит сказку (2-й аул) — прогресс уходит на сервер */
  await d.evaluate(() => { const a = document.querySelector('.aul[data-aul="1"]'); a.click(); }); await d.waitForSelector('#sNext');
  for (let i = 0; i < 25 && !(await d.$('#storyDone')); i++) { await d.click('#sNext'); await d.waitForTimeout(80); }
  await d.click('#storyDone'); await d.waitForSelector('.ovc'); await d.waitForTimeout(1200);
  assert.ok(dreqs.some((u) => /\/api\/group\/progress/.test(u))); ok('ребёнок прошёл аул: прогресс отправлен на сервер');
  /* новая вкладка: снова «Кім ойнайды?» */
  const p2 = await dctx.newPage(); await p2.goto(BASE + '/'); await p2.waitForSelector('.ax-tile'); assert.equal(await p2.evaluate(() => document.documentElement.dataset.view), 'space'); ok('новая вкладка: устройство помнит код, снова «Кім ойнайды?»');
  await p2.click('.ax-tile:has(b:text-is("Дана"))'); await p2.waitForSelector('.mapview'); await p2.click('.sp-ov [data-x=no]'); await p2.waitForSelector('#whoChip:not([hidden])'); await p2.click('#whoChip'); await p2.waitForSelector('.ax-tile'); ok('«Басқа бала»: кнопка с прозвищем возвращает к выбору ребёнка');
  await p2.close();

  /* ---- 4. кабинет видит прогресс: аулы, звёзды, последний вход, где занимался ---- */
  await t.reload(); await t.waitForSelector('.mapview'); await entry(t, false, 'teacher'); await gate(t); await t.waitForSelector('.sp-kid');
  const after = await kids(t); const nur = after.find((k) => k.nick === 'Нұр'), dana = after.find((k) => k.nick === 'Дана');
  assert.match(nur.text, /Ауыл: 2\/12/); assert.match(nur.text, /Соңғы кіру: \d\d\.\d\d\.\d{4}/); assert.match(dana.text, /Ауыл: 0\/12/); assert.ok(!/Орталықта|Үйде|Қайда/.test(nur.text + dana.text), 'в кабинете нет «где занимался»');
  ok('кабинет: у Нұра 2/12 аулов (перенесённый гостевой + пройденный) и дата входа; у Даны 0/12; «где занимался» в кабинете нет');
  await t.click('[data-act=logout]'); await t.waitForSelector('.sp-ov [data-x=yes]'); assert.equal(await t.locator('#fbov').count(), 0, 'на выходе примера нет'); await t.click('.sp-ov [data-x=yes]'); await t.waitForSelector('.mapview');
  assert.equal(await t.evaluate(() => localStorage.getItem('tb-space-key')), null); ok('«Шығу» из кабинета: только обычное подтверждение (без примера), ключ стёрт с устройства');
  await t.close(); await tctx.close();

  /* ---- 5. семья (телефон): создание, ключ, дети, вход по коду — всегда «дома», без режима класса ---- */
  const [fctx, f] = await mk(360, 740);
  const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const F = await createSpace(f, true, 'parent', 'Біздің отбасы');
  assert.ok(await noScroll(f), 'кабинет семьи на 360 px: горизонтальная прокрутка');
  assert.equal(await f.locator('[data-act=classStart]').count(), 0); assert.equal(await f.locator('[data-act=copyParents]').count(), 0);
  await addKid(f, 'Айя', 'at'); assert.ok(await noScroll(f)); ok('семья создана (телефон 360 px, без горизонтальной прокрутки); в кабинете нет режима класса; ребёнок добавлен');
  const [d2ctx, d2] = await mk(390, 844);
  await settings(d2, true); await d2.click('#sndp [data-space=join]'); await d2.fill('input[name=code]', F.code); await d2.press('input[name=code]', 'Enter');
  await d2.waitForSelector('.ax-tile'); assert.equal(await d2.locator('[data-act=place]').count(), 0); assert.match(await d2.textContent('[data-act=leaveDev]'), /Отбасынан шығу/);
  await d2.click('.ax-tile'); await d2.waitForSelector('.mapview');
  ok('вход по коду семьи: вопроса «где устройство» нет, кнопка «Отбасынан шығу»');
  await d2.click('#whoChip'); await d2.waitForSelector('[data-act=leaveDev]'); await d2.click('[data-act=leaveDev]'); await d2.waitForSelector('.sp-ov [data-x=yes]'); assert.equal(await d2.locator('#fbov').count(), 0);
  await d2.click('.sp-ov [data-x=yes]'); await d2.waitForSelector('.mapview'); assert.equal(await d2.evaluate(() => localStorage.getItem('tb-dev')), null); ok('выход из семьи на устройстве: обычное подтверждение без примера, код стёрт');
  await d2.evaluate(() => { document.querySelector('.aul[data-aul="0"]').click(); }); await d2.waitForSelector('.steps button, #sNext');
  await d2.waitForTimeout(300);
  await f.click('[data-act=back]'); await f.waitForSelector('.mapview'); await entry(f, true, 'parent'); await gate(f); await f.waitForSelector('.sp-kid');
  assert.ok(!/Үйде|Қайда/.test((await kids(f))[0].text)); ok('кабинет семьи: «где занимался» нет');
  await f.click('[data-act=delSpace]'); await f.waitForSelector('#fbov #fbAns'); assert.equal(await f.locator('.sp-ov').count(), 0, 'сначала пример, потом подтверждение');
  await gate(f); await f.waitForSelector('.sp-ov [data-x=yes]'); await f.click('.sp-ov [data-x=yes]'); await f.waitForSelector('.mapview');
  assert.equal(await f.evaluate(() => localStorage.getItem('tb-space-key')), null);
  const gone = await fetch(BASE + '/api/space', { headers: { 'x-space-key': F.key, 'cf-connecting-ip': rnd() } }); assert.equal(gone.status, 404);
  ok('удаление семьи: пример для взрослого → подтверждение → семья и ключ удалены на сервере');
  await f.close(); await d2.close(); await fctx.close(); await d2ctx.close();

  assert.deepEqual(errors, []); ok('нет ошибок в консоли');
  await browser.close(); console.log('все проверки пройдены: ' + n);
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
