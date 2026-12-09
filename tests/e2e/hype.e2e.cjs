/* «Жылдам» (блиц-задачи), задача дня, карточка «Бөлісу», челлендж /c/<slug> и экран ?screen=1; kk/ru, 390 и 1280 px, тёмная тема.
   Нужен бэкенд с миграцией 0010:
     sh deploy.sh && npx wrangler d1 migrations apply taiburyl --local --persist-to .e2e-state
     npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1 --binding ADMIN_USER_IDS=e2e-admin-0001   (в другом окне)
   Челлендж для теста (slug из EVENT, по умолчанию e2e-ev) создаётся заранее — SQL в локальной (или preview) базе:
     INSERT INTO events(id,slug,title,starts_at,ends_at,mode,created_at) VALUES('e2e-ev','e2e-ev','E2E',unixepoch()-3600,unixepoch()+86400*30,3,unixepoch());
   ADMIN_TOKEN=<токен сессии админа> — дополнительно проверить «Жасыру» на экране челленджа (необязательно).
   node tests/e2e/hype.e2e.cjs     (BASE=http://127.0.0.1:8788) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
const EVENT = process.env.EVENT || 'e2e-ev';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(BASE);   /* настоящий Cloudflare не принимает чужой cf-connecting-ip */
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const rnd = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h, init, opt) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, colorScheme: (opt && opt.dark) ? 'dark' : 'light', ...(LOCAL ? { extraHTTPHeaders: { 'cf-connecting-ip': rnd() } } : {}) });
    await ctx.addInitScript((i) => {
      try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (e) {}   /* в тесте — фолбэк «скачать / скопировать» */
      if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); if (i) Object.entries(i).forEach(([k, v]) => localStorage.setItem(k, v)); }
    }, init || null);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    return [ctx, p];
  };
  /* ход по решению (или любой другой легальный — ошибка) кликами по клеткам доски */
  const move = (p, wrong) => p.evaluate((wrong) => {
    const d = window.TBTrainer.debug(); if (!d || d.phase !== 'play' || !d.moves[d.idx]) return false;
    let m = d.moves[d.idx];
    if (wrong) { const g = new window.Chess(d.fen); const x = g.moves({ verbose: true }).find((v) => v.from + v.to !== m.slice(0, 4) && !v.promotion); m = x.from + x.to; }
    const tap = (s) => { const F = s.charCodeAt(0) - 97, R = +s[1] - 1, c = d.flip ? 7 - F : F, r = d.flip ? R : 7 - R;
      const e = document.querySelector(`#scene rect.gc[data-c="${c}"][data-r="${r}"]`); const b = e.getBoundingClientRect();
      const o = { bubbles: true, clientX: b.x + b.width / 2, clientY: b.y + b.height / 2, pointerId: 1, isPrimary: true, button: 0 };
      e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); e.dispatchEvent(new MouseEvent('click', o)); };
    tap(m.slice(0, 2)); tap(m.slice(2, 4)); return true;
  }, !!wrong);
  const hy = (p) => p.evaluate(() => window.TBHype.debug());
  /* решить k задач подряд (не быстрее 1.2 с на задачу — сервер проверяет темп) */
  const solve = async (p, k) => {
    for (let guard = 0; guard < k * 8 && (await hy(p)).res.length < k; guard++) { await p.waitForTimeout(1300); await move(p, false); await p.waitForTimeout(300); }
  };
  const miss = async (p, k) => { for (let i = 0, guard = 0; i < k && guard < 20; guard++) { await p.waitForTimeout(700); if (await move(p, true)) { i++; await p.waitForTimeout(900); } } };
  const noHScroll = async (p, label) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${label}: нет горизонтальной прокрутки`);

  /* ---- 1. 1280 kk: ссылка ?src=share → сразу «Жылдам»; партия, комбо, 3 ошибки, рекорд, карточка ---- */
  {
    const [ctx, p] = await mk(1280, 860);
    const srcReq = p.waitForRequest((r) => r.url().includes('/api/src') && r.method() === 'POST', { timeout: 8000 }).catch(() => null);
    await p.goto(BASE + '/?src=share');
    await p.waitForSelector('.hy-hero h1'); assert.equal((await p.textContent('.hy-hero h1')).trim(), 'Жылдам');
    assert.ok(!new URL(p.url()).searchParams.get('src'), 'метка src убрана из адреса');
    const sr = await srcReq; assert.ok(sr && /"src":"share"/.test(sr.postData() || ''), 'открытие по ?src=share засчитано');
    ok('1280 kk: /?src=share открывает «Жылдам» сразу, открытие засчитано, метка убрана из адреса');
    await p.click('.hy-go'); await p.waitForSelector('#hyScore'); await p.waitForSelector('#scene rect.gc');
    assert.equal(await p.locator('.hy-lives i.on').count(), 3);
    await solve(p, 4);
    let h = await hy(p); assert.equal(h.score, 1 + 1 + 2 + 2, '4 подряд: 1+1+2+2'); assert.equal(h.combo, 4);
    assert.match(await p.textContent('#hyCombo'), /×2/);
    ok('партия: 4 задачи подряд → счёт 6, комбо ×2 на табло');
    await miss(p, 3);
    await p.waitForSelector('.hy-res', { timeout: 8000 });
    assert.match(await p.textContent('.hy-big b'), /^6$/);
    assert.equal(await p.locator('.hy-rec').count(), 1, 'первый результат — рекорд');
    assert.equal(await p.locator('.hy-grid i').count(), 7); assert.equal(await p.locator('.hy-grid i.no').count(), 3);
    ok('3 ошибки — конец: счёт 6, «Жаңа рекорд!», сетка 4 ✓ / 3 ✗');
    const shareReq = p.waitForRequest((r) => r.url().includes('/api/hype/share'), { timeout: 8000 });
    await p.click('#hyShare'); await shareReq;
    await p.waitForSelector('#hyShareBox img');
    const img = await p.evaluate(() => { const i = document.querySelector('#hyShareBox img'); return { src: i.src.slice(0, 22), w: i.naturalWidth, h: i.naturalHeight }; });
    assert.equal(img.src, 'data:image/png;base64,'); assert.equal(img.w, 1080); assert.equal(img.h, 1350);
    const text = await p.textContent('#hyShText'); assert.match(text, /Тайбурыл Жылдам 🔥6 · taiburyl\.com\/\?src=share/);
    assert.ok(!/@|e2e/i.test(text), 'в тексте нет личных данных');
    ok('«Бөлісу»: без Web Share — карточка 1080×1350 (превью data:), ссылка «скачать», текст «Тайбурыл Жылдам 🔥6 · taiburyl.com/?src=share»');
    await p.click('#hyAgain'); await p.waitForSelector('#hyScore');
    assert.equal((await hy(p)).score, 0); ok('«Тағы бір рет» — новая партия одной кнопкой');
    await p.click('#hyStop'); await p.waitForSelector('.hy-res');
    await noHScroll(p, '1280 итог');
    await ctx.close();
  }

  /* ---- 2. 390 ru, тёмная тема: табло прижато к низу и видно во время партии; главная трека: плитки, кольцо цели ---- */
  {
    const [ctx, p] = await mk(390, 844, { 'tb-lang': 'ru', 'tb-track': 'puzzles', 'tb-pzth': 'dark' }, { dark: true });
    await p.goto(BASE + '/?src=share'); await p.waitForSelector('.hy-hero h1');
    assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'dark');
    assert.match(await p.textContent('.hy-go'), /Начать/);
    await p.click('.hy-go'); await p.waitForSelector('#hyScore'); await p.waitForTimeout(500);
    const box = await p.evaluate(() => { const r = document.querySelector('.hy-hudw').getBoundingClientRect(), b = document.querySelector('.bnav').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, nav: b.top, vh: innerHeight }; });
    assert.ok(box.top > box.vh / 2 && box.bottom <= box.nav + 1, `табло над нижним меню: ${JSON.stringify(box)}`);
    await solve(p, 1); assert.equal((await hy(p)).score, 1);
    await noHScroll(p, '390 партия');
    ok('390 ru тёмная: счёт, жизни и время прижаты к низу над меню и видны, задача решается');
    await p.click('#hyStop'); await p.waitForSelector('.hy-res');
    await p.click('#hyHome');
    await p.waitForSelector('.hy-home');
    assert.ok(await p.locator('[data-hy="rush"]').count() >= 1, 'плитка «Жылдам»');
    assert.ok(await p.locator('.hy-ring').count() >= 1, 'кольцо цели дня');
    await noHScroll(p, '390 главная трека');
    ok('главная трека: плитка «Жылдам», задача дня, кольцо цели');
    /* задача дня */
    await p.click('[data-hy="daily"]'); await p.waitForSelector('#scene rect.gc');
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(900); const d = await p.evaluate(() => window.TBTrainer.debug()); if (!d || d.phase !== 'play') break; await move(p, false); }
    await p.waitForFunction(() => /Задача дня решена/.test((document.getElementById('msg') || {}).textContent || ''), null, { timeout: 8000 });
    ok('задача дня решена — итог с долей решивших');
    await ctx.close();
  }

  /* ---- 3. челлендж /c/<slug>: ник по умолчанию, фильтр мата, «18 жастамын», партия, место в таблице, экран ---- */
  {
    const [ctx, p] = await mk(390, 844);
    await p.goto(`${BASE}/c/${EVENT}`); assert.ok(new URL(p.url()).searchParams.get('c') === EVENT, '/c/<slug> → /?c=<slug>');
    await p.waitForSelector('.hy-join input:not([type=checkbox])');
    const sug = await p.inputValue('.hy-join input:not([type=checkbox])'); assert.match(sug, /^[\p{L}]+-\d{1,3}$/u, 'предложен ник «Слово-число»');
    await p.fill('.hy-join input:not([type=checkbox])', 'Сука-1'); await p.check('.hy-join input[type=checkbox]'); await p.click('.hy-join button[type=submit]');
    await p.waitForTimeout(800); assert.equal(await p.locator('.hy-join').count(), 1, 'грубый ник не принят');
    await p.fill('.hy-join input:not([type=checkbox])', 'X.y.й'); await p.click('.hy-join button[type=submit]'); await p.waitForTimeout(500);
    assert.equal(await p.locator('.hy-join').count(), 1, 'точки в нике не принимаются');
    await p.fill('.hy-join input:not([type=checkbox])', sug); await p.uncheck('.hy-join input[type=checkbox]'); await p.click('.hy-join button[type=submit]'); await p.waitForTimeout(500);
    assert.equal(await p.locator('.hy-join').count(), 1, 'без «18 жастамын» не пускает');
    await p.check('.hy-join input[type=checkbox]'); await p.click('.hy-join button[type=submit]');
    await p.waitForSelector('.hy-you'); assert.match(await p.textContent('.hy-you'), new RegExp(sug));
    ok(`челлендж: ник по умолчанию «${sug}», мат и точки отклонены, без отметки 18+ не пускает, участник записан`);
    await p.click('#hyEvGo'); await p.waitForSelector('#hyScore');
    await solve(p, 2); await miss(p, 3);
    await p.waitForSelector('.hy-rank'); assert.match(await p.textContent('.hy-rank'), /Челленджде \d+-орын/);
    ok('партия челленджа: место в таблице челленджа на итоговом экране');
    await ctx.close();
    /* экран 1920×1080 */
    const [sctx, s] = await mk(1920, 1080);
    if (ADMIN_TOKEN) await sctx.addCookies([{ name: 'tb_session', value: ADMIN_TOKEN, url: BASE }]);
    await s.goto(`${BASE}/c/${EVENT}?screen=1`); await s.waitForSelector('#csRows li');
    assert.equal(await s.evaluate(() => document.documentElement.dataset.theme), 'dark');
    assert.ok((await s.locator('#csRows li').count()) <= 10);
    assert.ok(await s.locator(`#csRows li[data-nick="${sug}"]`).count() === 1, 'игрок на экране');
    const qr = await s.evaluate(() => { const r = document.querySelector('#csQR svg').getBoundingClientRect(); return { w: r.width, url: document.querySelector('.cs-url').textContent }; });
    assert.ok(qr.w >= 240, 'QR крупный'); assert.ok(qr.url.endsWith(`/c/${EVENT}`));
    assert.equal(await s.evaluate(() => document.querySelectorAll('audio').length), 0, 'без звука');
    assert.ok(await s.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), '1920×1080 без прокрутки');
    ok('экран ?screen=1 на 1920×1080: тёмный, топ-10, QR на /c/<slug>, без звука и прокрутки');
    /* заголовок: «Жылдам · <название>», но без дубля, если «Жылдам» уже есть в названии */
    const evTitle = await s.evaluate(() => window.TBCScreen.debug().last.event.title);
    if (!/жылдам/i.test(evTitle)) assert.equal((await s.textContent('#csTitle')).trim(), `Жылдам · ${evTitle}`);
    await s.route(`**/api/hype/event/${EVENT}*`, async (r) => { const res = await r.fetch(); const j = await res.json(); j.event.title = 'Нархоз Жылдам челленджі'; await r.fulfill({ response: res, json: j }); });
    await s.reload(); await s.waitForSelector('#csTitle');
    assert.equal((await s.textContent('#csTitle')).trim(), 'Нархоз Жылдам челленджі', 'без дубля «Жылдам»');
    await s.unroute(`**/api/hype/event/${EVENT}*`); await s.reload(); await s.waitForSelector('#csRows li');
    ok('заголовок экрана: «Жылдам · …», а если «Жылдам» уже в названии — без префикса');
    if (ADMIN_TOKEN) {
      const btn = s.locator(`#csRows li[data-nick="${sug}"] .cs-hide`);
      await btn.click(); assert.equal(await s.locator(`#csRows li[data-nick="${sug}"]`).count(), 0, 'строка пропала сразу');
      await s.waitForTimeout(1200); assert.equal(await s.locator(`#csRows li[data-nick="${sug}"]`).count(), 0, 'и не вернулась после обновления');
      ok('админ: «Жасыру» на экране — строка пропадает мгновенно');
      /* поле «Сілтеме» в админке: pattern рабочий (браузер не выбрасывает его как неверное регулярное выражение) */
      const a = await sctx.newPage(); const patErr = [];
      a.on('console', (m) => { if (/Pattern attribute/i.test(m.text())) patErr.push(m.text()); });
      await a.goto(`${BASE}/admin`); await a.waitForSelector('#evSlug');
      const v = await a.evaluate(() => { const i = document.getElementById('evSlug');
        return Object.fromEntries(['narxoz', 'Narxoz', 'demo-day-14', 'x', '-ab', 'ab-', 'a b', 'нархоз', 'a.b'].map((s) => { i.value = s; return [s, i.validity.valid]; })); });
      assert.deepEqual(v, { narxoz: true, Narxoz: true, 'demo-day-14': true, x: false, '-ab': false, 'ab-': false, 'a b': false, 'нархоз': false, 'a.b': false }, JSON.stringify(v));
      assert.deepEqual(patErr, [], 'нет ошибки pattern в консоли');
      await a.close();
      ok('админ: поле «Сілтеме» проверяет ссылку в браузере (латиница, цифры, дефис не по краям), ошибки pattern нет');
    } else {
      assert.equal(await s.locator('.cs-hide').count(), 0, 'без админа кнопок «Жасыру» нет');
      ok('без прав админа кнопок «Жасыру» на экране нет');
    }
    await sctx.close();
  }

  /* ---- 4. детский режим не тронут: карта сказок открывается как раньше, плиток Жылдам нет ---- */
  {
    const [ctx, p] = await mk(390, 844);
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview');
    assert.equal(await p.locator('.hy-home, .hy-tile').count(), 0);
    ok('детский режим: карта сказок без «Жылдам», рейтинга и таблиц');
    await ctx.close();
  }

  await browser.close();
  assert.deepEqual(errors, [], 'нет ошибок в консоли');
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error(e); process.exit(1); });
