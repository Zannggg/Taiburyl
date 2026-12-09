/* Понятный вход (feature/clear-entry), 390 и 1280 px, kk и ru:
   1) новый посетитель → лендинг (три двери, ссылка «код») → «Балаға» → детская оболочка → переключатель «Балалар | Ересектер»
      → взрослая оболочка → «Жылдам» открывается (второй пункт меню, после «Басты»); выбор режима запоминается; логотип → лендинг;
      «Ересектерге» нет ни в одной оболочке; в меню «Кіру» лендинга нет «Кілтпен кіру».
   2) ребёнок входит по коду группы: учитель (аккаунт) создал группу и ребёнка с именем (с согласием) → на новом устройстве
      «Мен оқушымын — код енгізу» → код → ребёнок выбирает себя по имени → в шапке его имя.
   Бэкенд: sh deploy.sh && npx wrangler d1 migrations apply taiburyl --local --persist-to .e2e-state
           npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1   (в другом окне)
           node tests/e2e/entry.e2e.cjs     (BASE=…) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const rnd = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;
const run = Date.now().toString(36);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, lang) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone, colorScheme: 'dark', ...(/^http:\/\/127\./.test(BASE) ? { extraHTTPHeaders: { 'cf-connecting-ip': rnd() } } : {}) });
    await ctx.addInitScript((lg) => { if (sessionStorage.getItem('s0')) return; sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-lang', lg); }, lang);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    return [ctx, p, phone];
  };
  const noHScroll = async (p, what) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, 'горизонтальная прокрутка: ' + what);
  const navSel = (phone) => (phone ? '#bnav' : '#nav');

  /* ---- 1. новый посетитель: лендинг → «Балаға» → дети → переключатель → взрослые → «Жылдам» ---- */
  for (const [w, lang] of [[390, 'kz'], [1280, 'kz'], [390, 'ru'], [1280, 'ru']]) {
    const tag = `${lang} ${w}`;
    const [ctx, p, phone] = await mk(w, lang);
    await p.goto(BASE + '/'); await p.waitForSelector('.lp-doors');
    assert.deepEqual(await p.$$eval('.lp-doors [data-lp]', (a) => a.map((e) => e.dataset.lp)), ['kids', 'self', 'teacher']);
    const doors = await p.$$eval('.lp-doors [data-lp]', (a) => a.map((e) => e.getBoundingClientRect()));
    if (!phone) assert.ok(Math.max(...doors.map((r) => r.width)) - Math.min(...doors.map((r) => r.width)) < 2, 'три двери одного веса');
    assert.match(await p.textContent('.lp-codel'), lang === 'ru' ? /Я ученик — ввести код/ : /Мен оқушымын — кодты енгізу/);
    await noHScroll(p, 'лендинг ' + tag);
    /* меню «Кіру / Войти»: только аккаунт и код */
    if (!phone) {
      await p.click('[data-lp=login]'); await p.waitForSelector('.lp-pop');
      assert.deepEqual(await p.$$eval('.lp-pop [data-lp]', (a) => a.map((e) => e.dataset.lp)), ['in-account', 'in-code']);
      await p.click('[data-lp=login]');
    }
    /* «Балаға» → детская оболочка */
    await p.click('.lp-doors [data-lp=kids]');
    const skip = await p.waitForSelector('#tutSkip', { timeout: 5000 }).catch(() => null); if (skip) await skip.click();
    await p.waitForSelector('.mapview');
    assert.equal(await p.evaluate(() => localStorage.getItem('tb-track')), 'tales');
    const sw = '#modeSw';
    assert.ok(await p.locator(sw).isVisible(), 'переключатель режима виден ' + tag);
    if (phone) assert.equal(await p.locator('#mtop #modeSw').count(), 1, 'на телефоне — в шапке');
    assert.equal(await p.getAttribute(`${sw} [data-mode=kids]`, 'aria-pressed'), 'true');
    assert.match(await p.textContent(sw), lang === 'ru' ? /Дети.*Взрослые/ : /Балалар.*Ересектер/);
    const kidsNav = await p.textContent(navSel(phone));
    assert.doesNotMatch(kidsNav, /Ересектерге|Для взрослых/);
    assert.doesNotMatch(await p.textContent('body'), /Ересектерге|Для взрослых/);
    if (!phone) assert.match(await p.textContent('#adultBtn'), lang === 'ru' ? /Родителям и учителям/ : /Ата-ана \/ мұғалім/);
    await noHScroll(p, 'дети ' + tag);
    /* переключатель → взрослые; выбор сохраняется */
    await p.click(`${sw} [data-mode=adult]`); await p.waitForSelector('.pz-dash');
    assert.equal(await p.evaluate(() => localStorage.getItem('tb-track')), 'puzzles');
    assert.equal(await p.getAttribute(`${sw} [data-mode=adult]`, 'aria-pressed'), 'true');
    assert.ok(await p.locator(sw).isVisible());
    const items = await p.$$eval(`${navSel(phone)} [data-v]`, (a) => a.map((e) => e.dataset.v));
    assert.deepEqual(items.slice(0, 2), ['trainer', 'rush'], '«Басты», затем «Жылдам»');
    assert.doesNotMatch(await p.textContent('body'), /Ересектерге|Для взрослых/);
    if (!phone) assert.match(await p.textContent('#adultBtn'), lang === 'ru' ? /Войти/ : /Кіру/);
    await noHScroll(p, 'взрослые ' + tag);
    await p.reload(); await p.waitForSelector('.pz-dash');
    ok(`${tag}: лендинг (3 двери, код) → «Балаға» → дети → переключатель → взрослые; режим запоминается; «Ересектерге» нет`);
    /* «Жылдам» открывается; «Басты» возвращает на главный экран взрослых */
    await p.click(`${navSel(phone)} [data-v=rush]`); await p.waitForSelector('#hyGo');
    assert.equal(await p.getAttribute(`${navSel(phone)} [data-v=rush]`, 'aria-current'), 'true');
    await p.click(`${navSel(phone)} [data-v=trainer]`); await p.waitForSelector('.pz-dash');
    /* логотип → лендинг */
    await p.click(phone ? '#mbrand' : '#home');
    await p.waitForSelector('.lp-doors');
    ok(`${tag}: «Жылдам» открывается, «Басты» — главный экран взрослых, логотип — лендинг`);
    await ctx.close();
  }

  /* ---- 2. ребёнок входит по коду группы и выбирает себя по имени ---- */
  {
    const [tctx, t] = await mk(1280, 'kz');
    await t.goto(BASE + '/'); await t.waitForSelector('.lp-doors');
    const api = (method, path, body) => t.evaluate(async ([m, u, b]) => { const r = await fetch(u, { method: m, credentials: 'same-origin', headers: b ? { 'content-type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined }); return { status: r.status, data: await r.json().catch(() => null) }; }, [method, path, body]);
    const reg = await api('POST', '/api/auth/register', { email: `entry-${run}@example.com`, password: 'correct-horse-9', role: 'teacher', lang: 'kk', consent_version: await t.evaluate(() => TBAuth.consentVersion), adult_confirmed: true });
    assert.equal(reg.status, 201, JSON.stringify(reg.data));
    const g = (await api('POST', '/api/groups', { name: '2Б сынып' })).data.group;
    assert.equal((await api('POST', '/api/children', { nickname: 'Әли Б.', avatar: 'at', group_id: g.id })).data.error.code, 'NAME_CONSENT_REQUIRED');
    assert.equal((await api('POST', '/api/children', { nickname: 'Әли Б.', avatar: 'at', group_id: g.id, name_consent: true })).status, 201);
    assert.equal((await api('POST', '/api/children', { nickname: 'Барыс', avatar: 'tura', group_id: g.id })).status, 201);
    for (const [w, lang] of [[390, 'kz'], [1280, 'ru']]) {
      const [ctx, p, phone] = await mk(w, lang);
      await p.goto(BASE + '/'); await p.waitForSelector('.lp-codel [data-lp=code]');
      await p.click('.lp-codel [data-lp=code]');
      await p.waitForSelector('input[name=code]'); await p.fill('input[name=code]', g.join_code); await p.press('input[name=code]', 'Enter');
      await p.waitForSelector('.ax-tile');
      const names = await p.$$eval('.ax-tile b', (a) => a.map((e) => e.textContent.trim()));
      assert.ok(names.includes('Әли Б.') && names.includes('Барыс'), 'имя и ник в списке группы: ' + names);
      await p.click('.ax-tile:has(b:text-is("Әли Б."))');
      await p.waitForFunction(() => /Әли Б\./.test(document.body.textContent));
      await p.waitForSelector('.mapview, .pz-dash');
      await noHScroll(p, 'ребёнок ' + w);
      ok(`${lang} ${w}: ребёнок входит по ссылке «код» с лендинга, выбирает себя по имени «Әли Б.»`);
      await ctx.close();
    }
    await api('DELETE', '/api/auth/account', { password: 'correct-horse-9' });
    await tctx.close();
  }

  assert.deepEqual(errors, [], errors.join('\n'));
  ok('без ошибок в консоли');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
