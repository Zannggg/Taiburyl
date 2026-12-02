/* Реклама /?src=<метка> (экран в Нархозе): сразу задача «мат в 1 ход» без регистрации и без приложения, kk/ru по языку браузера,
   переключатель языка, неверный ход → «Қайта көріңіз», подсказки, верный ход Re8# → «Керемет!» и кнопки в тренажёр (#puzzles)
   и на лендинг (#about); учёт POST /api/src (open, solve); блок «Источники» в /admin/stats; скорость на телефоне. 390 и 1280 px.
   Запуск (бэкенд как в docs/HANDOFF.md, «Тесты v2»): sh deploy.sh; npx wrangler pages dev deploy --port 8790 --persist-to .e2e-state …
   BASE=http://127.0.0.1:8790 node tests/e2e/screen.e2e.cjs     Preview: BASE=https://<ветка>.taiburyl-app.pages.dev node tests/e2e/screen.e2e.cjs */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = (process.env.BASE || `http://127.0.0.1:${process.env.PORT || '8790'}`).replace(/\/$/, '');
const SRC = 'e2e-test';   // метка тестов: настоящие метки (narxoz-screen) в счётчики не попадают — их запросы /api/src тест обрывает
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h, { locale = 'ru-RU', init, blockSrc } = {}) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, locale });
    if (init) await ctx.addInitScript((i) => { Object.entries(i).forEach(([k, v]) => localStorage.setItem(k, v)); }, init);
    const p = await ctx.newPage();
    const src = [];
    p.on('pageerror', (e) => errors.push(`PAGEERR ${w} ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push(`CONSOLE ${w} ${m.text()}`); });
    p.on('request', (r) => { if (r.url().endsWith('/api/src')) src.push(JSON.parse(r.postData() || '{}')); });
    if (blockSrc) await p.route('**/api/src', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
    return { ctx, p, phone, src };
  };
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}`); };
  const sqPoint = async (p, sq) => { const b = await p.locator('#board').boundingBox(); const f = sq.charCodeAt(0) - 97, r = 8 - +sq[1];
    return { x: b.x + (f + 0.5) * b.width / 8, y: b.y + (r + 0.5) * b.height / 8 }; };
  const tap = async (p, phone, sq) => { const c = await sqPoint(p, sq); if (phone) await p.touchscreen.tap(c.x, c.y); else await p.mouse.click(c.x, c.y); };
  const drag = async (p, from, to) => { const a = await sqPoint(p, from), b = await sqPoint(p, to);
    await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await p.mouse.move(b.x, b.y, { steps: 4 }); await p.mouse.up(); };
  const dbg = (p) => p.evaluate(() => window.TBScreen.debug());
  const msg = (p) => p.textContent('#msg');
  const title = async (p) => (await p.textContent('#titleT')).replace(/\u00a0/g, ' ');

  for (const [w, h] of [[390, 844], [1280, 800]]) {
    /* ---- 1. открытие: задача сразу, без приложения; язык браузера ---- */
    const { ctx, p, phone, src } = await mk(w, h, { locale: 'ru-RU' });
    const loaded = [];
    p.on('request', (r) => loaded.push(new URL(r.url()).pathname));
    const res = await p.goto(`${BASE}/?src=${SRC}`);
    assert.equal(res.status(), 200);
    assert.equal(new URL(p.url()).search, `?src=${SRC}`, 'адрес не меняется (без перехода)');
    await p.waitForSelector('#board svg .pc');
    assert.equal(await title(p), 'Белые начинают. Мат в 1 ход');
    assert.equal(await p.getAttribute('html', 'lang'), 'ru');
    assert.equal(await p.locator('#board .pc').count(), 18, 'на доске 18 фигур');
    for (const f of ['/app.js', '/auth.js', '/redesign.js', '/trainer.js', '/vendor/chess.js']) assert.ok(!loaded.includes(f), `не грузится ${f}`);
    assert.equal(await p.locator('[data-lg]').count(), 2, 'переключатель языка');
    assert.equal(await p.locator('input, form').count(), 0, 'никакой регистрации');
    const csp = res.headers()['content-security-policy'] || '';
    assert.match(csp, /default-src 'none'/, 'CSP на странице');
    assert.equal(res.headers()['x-frame-options'], 'DENY');
    // доска и кнопка подсказки на телефоне видны без прокрутки
    const vb = await p.evaluate(() => { const b = document.getElementById('board').getBoundingClientRect(), hb = document.getElementById('hintB').getBoundingClientRect(); return { board: b.bottom, hint: hb.bottom, ih: innerHeight, bw: b.width }; });
    assert.ok(vb.board <= vb.ih && vb.hint <= vb.ih, `${w}: доска и подсказка в первом экране (${JSON.stringify(vb)})`);
    assert.ok(vb.bw >= (phone ? 340 : 420), `${w}: доска крупная (${vb.bw})`);
    await noHScroll(p, `${w} открытие`);
    await p.waitForTimeout(300);
    assert.deepEqual(src, [{ src: SRC, ev: 'open' }], 'учтено «открыли»');
    ok(`${w}px: /?src=${SRC} — сразу задача (ru по языку браузера), без app.js и регистрации, CSP, доска в первом экране, учёт open`);

    /* ---- 2. неверный ход → «Попробуйте ещё», позиция возвращается; подсказки ---- */
    await tap(p, phone, 'd2'); await tap(p, phone, 'd7');
    await p.waitForFunction(() => /Попробуйте ещё/.test(document.getElementById('msg').textContent));
    await p.waitForFunction(() => !window.TBScreen.debug().busy && document.querySelector('#board .pc[data-sq="d2"]'));
    assert.equal(await p.locator('#board .pc[data-sq="d7"]').count(), 0, 'ферзь вернулся на d2');
    assert.equal((await dbg(p)).phase, 'play');
    // ход чужой фигурой и невозможный ход ничего не делают
    await tap(p, phone, 'g8'); await tap(p, phone, 'e1'); await tap(p, phone, 'h5');
    assert.equal(await p.locator('#board .pc[data-sq="e1"]').count(), 1);
    await p.click('#hintB'); assert.equal(await msg(p), 'Попробуйте ходом ладьи');
    await p.click('#hintB'); assert.equal(await msg(p), 'Посмотрите на последнюю горизонталь');
    assert.equal(await p.isDisabled('#hintB'), true, 'подсказок две');
    ok(`${w}px: неверный ход → «Попробуйте ещё», позиция возвращается; подсказки «Попробуйте ходом ладьи» → «последняя горизонталь»`);

    /* ---- 3. верный ход (на телефоне нажатиями, на компьютере перетаскиванием) ---- */
    if (phone) { await tap(p, phone, 'e1'); await tap(p, phone, 'e8'); } else await drag(p, 'e1', 'e8');
    await p.waitForFunction(() => window.TBScreen.debug().phase === 'done');
    assert.match(await msg(p), /^Отлично!\s*Мат! Ладья вышла на последнюю горизонталь — королю некуда бежать\.$/);
    assert.equal(await p.textContent('#goMore'), 'Ещё задача');
    assert.equal(await p.textContent('#goAbout'), 'О Тайбурыле');
    assert.equal(await p.getAttribute('#goMore', 'href'), '/#puzzles');
    await p.waitForTimeout(300);
    assert.deepEqual(src, [{ src: SRC, ev: 'open' }, { src: SRC, ev: 'solve' }], 'учтено «решили»');
    await noHScroll(p, `${w} решено`);
    await p.screenshot({ path: `/tmp/screen-${w}-solved.png` }).catch(() => {});
    ok(`${w}px: Re8# → «Отлично!», кнопки «Ещё задача» и «О Тайбурыле», учёт solve`);

    /* ---- 4. повтор в той же вкладке не считается; «Ещё задача» → тренажёр «Мат в 1 ход» на том же языке ---- */
    await p.reload(); await p.waitForSelector('#board svg .pc'); await p.waitForTimeout(300);
    assert.equal(src.length, 2, 'перезагрузка не считается второй раз');
    await tap(p, phone, 'e1'); await tap(p, phone, 'e8'); await p.waitForSelector('#goMore');
    await Promise.all([p.waitForURL(`${BASE}/`), p.click('#goMore')]);
    await p.waitForFunction(() => window.TBTrainer && window.TBTrainer.debug() && window.TBTrainer.debug().key === 'mateIn1-1', null, { timeout: 20000 });
    assert.equal(await p.evaluate(() => localStorage.getItem('tb-lang')), 'ru');
    assert.equal(await p.evaluate(() => localStorage.getItem('tb-track')), 'puzzles');
    assert.equal(new URL(p.url()).hash, '', 'хэш убран');
    await noHScroll(p, `${w} тренажёр`);
    ok(`${w}px: «Ещё задача» → тренажёр, набор «Мат в 1 ход», язык ru сохранён`);
    await ctx.close();

    /* ---- 5. казахский по языку браузера, переключатель, «Тайбурыл туралы» → лендинг ---- */
    const k = await mk(w, h, { locale: 'kk-KZ', blockSrc: true });
    await k.p.goto(`${BASE}/?src=narxoz-screen`); await k.p.waitForSelector('#board svg .pc');
    assert.equal(await title(k.p), 'Ақтар жүреді. 1 жүрісте мат');
    assert.equal(await k.p.getAttribute('html', 'lang'), 'kk');
    await k.p.click('[data-lg=ru]'); assert.equal(await title(k.p), 'Белые начинают. Мат в 1 ход');
    assert.equal(await k.p.evaluate(() => localStorage.getItem('tb-lang')), 'ru');
    await k.p.click('[data-lg=kz]'); assert.equal(await title(k.p), 'Ақтар жүреді. 1 жүрісте мат');
    await tap(k.p, k.phone, 'b3'); await tap(k.p, k.phone, 'f7');
    await k.p.waitForFunction(() => /Қайта көріңіз/.test(document.getElementById('msg').textContent));
    await k.p.waitForFunction(() => !window.TBScreen.debug().busy);
    await k.p.click('#hintB'); assert.equal(await msg(k.p), 'Турамен жүріп көріңіз');
    await tap(k.p, k.phone, 'e1'); await tap(k.p, k.phone, 'e8');
    await k.p.waitForSelector('#goAbout');
    assert.match(await msg(k.p), /^Керемет!\s*Мат! Тура соңғы қатарға шықты — патшаның қашар жері жоқ\.$/);
    assert.equal(await k.p.textContent('#goMore'), 'Тағы есеп шешу');
    assert.equal(await k.p.textContent('#goAbout'), 'Тайбурыл туралы');
    assert.deepEqual(k.src.map((x) => x.ev), ['open', 'solve']);
    await Promise.all([k.p.waitForURL(`${BASE}/`), k.p.click('#goAbout')]);
    await k.p.waitForSelector('.lp');
    assert.equal(await k.p.getAttribute('.lp', 'lang'), 'kk');
    await noHScroll(k.p, `${w} лендинг`);
    ok(`${w}px: kk по языку браузера («Ақтар жүреді…», «Қайта көріңіз», «Турамен жүріп көріңіз», «Керемет!»), переключатель, «Тайбурыл туралы» → лендинг`);
    await k.ctx.close();

    /* ---- 6. возвращающийся посетитель тоже попадает на лендинг; сохранённый язык сильнее языка браузера ---- */
    const r = await mk(w, h, { locale: 'kk-KZ', blockSrc: true, init: { 'tb-intro': '1', 'tb-track': 'puzzles', 'tb-lang': 'ru' } });
    await r.p.goto(`${BASE}/?src=${SRC}`); await r.p.waitForSelector('#board svg .pc');
    assert.equal(await title(r.p), 'Белые начинают. Мат в 1 ход');
    await r.p.goto(`${BASE}/#about`); await r.p.waitForSelector('.lp');
    ok(`${w}px: сохранённый язык сайта сильнее языка браузера; /#about открывает лендинг и вернувшемуся посетителю`);
    await r.ctx.close();
  }

  /* ---- 7. без src и с неверной меткой — обычный сайт ---- */
  {
    const { ctx, p } = await mk(390, 844, { blockSrc: true });
    for (const u of ['/', '/?src=bad_src', `/?src=${'a'.repeat(33)}`, '/?src=', '/?lang=ru']) {
      await p.goto(BASE + u); await p.waitForSelector('#app');
      assert.equal(await p.locator('.sc-board').count(), 0, `${u}: обычный сайт`);
    }
    ok('без src, с пустой, длинной или неверной меткой — обычный сайт');
    await ctx.close();
  }

  /* ---- 8. /admin/stats: блок «Источники» (ответ API подменён — права админа в тесте не нужны) ---- */
  for (const w of [390, 1280]) {
    const { ctx, p } = await mk(w, 900, { init: { 'tb-lang': 'ru' } });
    const day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
    const z = { today: 0, d7: 0, d30: 0 };
    const fake = { generated_at: Math.floor(Date.now() / 1000), timezone: 'Asia/Almaty (UTC+5)',
      registrations: { today: { self: 0, parent: 0, teacher: 0, total: 0 }, d7: { self: 0, parent: 0, teacher: 0, total: 0 }, d30: { self: 0, parent: 0, teacher: 0, total: 0 },
        by_day: Array.from({ length: 30 }, (_, i) => ({ date: `2026-11-${String(i + 1).padStart(2, '0')}`, self: 0, parent: 0, teacher: 0, total: 0 })) },
      active_users: { today: 0, d7: 0 }, puzzles_solved: z, tests_taken: z, teacher_groups: { active7: 0, total: 0 }, homework: { d7: 0, d30: 0, total: 0 }, subscriptions: null,
      sources: { totals: [{ src: 'narxoz-screen', today: { opens: 41, solves: 17 }, d7: { opens: 120, solves: 52 }, d30: { opens: 1234, solves: 601 } }],
        by_day: [{ date: day, src: 'narxoz-screen', opens: 41, solves: 17 }] } };
    await p.route('**/api/admin/stats', (rt) => rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fake) }));
    await p.goto(`${BASE}/admin/stats`); await p.waitForSelector('#stSrc');
    assert.equal(await p.textContent('#stSrc h2'), 'Источники');
    const txt = await p.textContent('#stSrc');
    assert.match(txt, /narxoz-screen/); assert.match(txt, /41 \/ 17/); assert.match(txt, /1\s234 \/ 601/);
    assert.match(txt, /Открыли/); assert.match(txt, /Решили/);
    await noHScroll(p, `${w} admin/stats`);
    await p.screenshot({ path: `/tmp/screen-admin-${w}.png`, fullPage: true }).catch(() => {});
    ok(`${w}px: /admin/stats — блок «Источники»: метка, открыли / решили за сегодня, 7 и 30 дней и по дням`);
    await ctx.close();
  }

  /* ---- 9. скорость на телефоне: медленный 4G и CPU ×4 ---- */
  {
    const { ctx, p } = await mk(390, 844, { blockSrc: true });
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    let bytes = 0; cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
    const t0 = Date.now();
    await p.goto(`${BASE}/?src=${SRC}`, { waitUntil: 'commit' });
    await p.waitForSelector('#board svg .pc');
    const board = Date.now() - t0;
    await p.waitForLoadState('load');
    const load = Date.now() - t0;
    const lcp = await p.evaluate(() => new Promise((res) => { new PerformanceObserver((l) => { const e = l.getEntries(); res(Math.round(e[e.length - 1].startTime)); }).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => res(-1), 3000); }));
    console.log(`# скорость (сеть 1.6 Мбит/с, 150 мс, CPU ×4): доска ${board} мс, load ${load} мс, LCP ${lcp} мс, ${Math.round(bytes / 1024)} КБ`);
    assert.ok(board < 3000, `доска за ${board} мс`);
    assert.ok(bytes < 150 * 1024, `страница весит ${Math.round(bytes / 1024)} КБ`);
    ok(`телефон, медленная сеть и CPU ×4: доска через ${board} мс, ${Math.round(bytes / 1024)} КБ`);
    await ctx.close();
  }

  assert.deepEqual(errors, [], errors.join('\n'));
  ok('без ошибок в консоли');
  await browser.close();
  console.log(`1..${n}`);
})().catch((e) => { console.error(e); process.exit(1); });
