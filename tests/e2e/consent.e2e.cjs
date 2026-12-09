/* Политика v7 (имя ребёнка; с v6 — галочка трансграничной передачи): галочка согласия с трансграничной передачей при регистрации; экран повторного согласия у аккаунта со старой
   версией политики; вход ребёнка по коду группы — без экрана согласия (даже если на устройстве вошёл «старый» взрослый);
   /pricing без Kaspi; /admin по email не открывается. SHOTS=<папка> — скриншоты экрана согласия kk/ru 390/1280.
   Нужен бэкенд: sh deploy.sh && npx wrangler d1 migrations apply taiburyl --local --persist-to .e2e-state
                 npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1   (в другом окне)
                 node tests/e2e/consent.e2e.cjs     (BASE=https://<preview>.pages.dev — проверка Preview) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
const SHOTS = process.env.SHOTS || '';
const PASS = 'correct-horse-9';
const run = Date.now().toString(36);
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const rnd = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;
const cleanup = [];   /* { ctx, page } — аккаунты, созданные тестом; удаляются в конце */

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h, lang) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, ...(/^http:\/\/127\./.test(BASE) ? { extraHTTPHeaders: { 'cf-connecting-ip': rnd() } } : {}) });
    await ctx.addInitScript((lg) => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); localStorage.setItem('tb-lang', lg); } }, lang || 'kz');
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview'); await p.waitForTimeout(300);
    return [ctx, p, phone];
  };
  const openAdult = async (p, phone) => { if (!phone) return p.click('#adultBtn'); await p.waitForSelector('#avM:not([hidden]), #bnav [data-v=adults]'); await p.click((await p.locator('#avM:not([hidden])').count()) ? '#avM' : '#bnav [data-v=adults]'); };
  const api = (p, method, path, body, headers) => p.evaluate(async ([m, u, b, h]) => { const r = await fetch(u, { method: m, credentials: 'same-origin', headers: { ...(b ? { 'content-type': 'application/json' } : {}), ...(h || {}) }, body: b ? JSON.stringify(b) : undefined }); let d = null; try { d = await r.json(); } catch (e) {} return { status: r.status, data: d }; }, [method, path, body, headers]);
  const shot = async (p, name) => { if (!SHOTS) return; await p.waitForTimeout(400); await p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }); };

  /* ---- 1. /pricing: нет Kaspi и инструкции перевода, есть «Хабарласу» с готовым текстом ---- */
  {
    const [ctx, p] = await mk(1280, 900);
    await p.goto(BASE + '/pricing'); await p.waitForSelector('.pr-pay');
    const html = await p.content();
    assert.doesNotMatch(html, /kaspi|708 585|708585/i);
    assert.match(await p.textContent('.pr-pay'), /Төлем жақында қосылады/);
    const href = await p.getAttribute('.pr-pay a', 'href');
    assert.equal(href, 'https://wa.me/77067037054?text=' + encodeURIComponent('Сәлеметсіз бе, Тайбурыл тарифі қызықтырады'));
    const pi = await api(p, 'GET', '/api/pay-info'); assert.deepEqual(pi.data, { enabled: false });
    assert.match(await p.textContent('.pr-grid'), /18 жастан/);
    await ctx.close(); ok('/pricing: Kaspi нет, «Төлем жақында қосылады» + «Хабарласу» (WhatsApp с текстом), pay-info {enabled:false}, «Жеке» — 18+');
  }

  /* ---- 2. регистрация: новая галочка (трансграничная передача), без неё не регистрирует ---- */
  const email1 = `consent-new-${run}@example.com`;
  {
    const [ctx, p, phone] = await mk(390, 844);
    await openAdult(p, phone); await p.waitForSelector('[data-form=login]');
    await p.click('[data-act=toReg]'); await p.click('[data-act=regRole][data-v=parent]'); await p.waitForSelector('[data-form=register]');
    const chk = await p.textContent('[data-form=register] label:has([name=consent])');
    assert.match(chk, /Құпиялылық саясатымен келісемін, соның ішінде деректердің трансшекаралық берілуіне/);
    assert.match(chk, /Қазақстаннан тыс Cloudflare/);
    await p.fill('[name=email]', email1); await p.fill('[name=password]', PASS);
    await p.check('[name=adult]');
    await p.click('[data-form=register] button[type=submit]'); await p.waitForSelector('[data-form=register] .ax-err');
    await p.check('[name=consent]'); await p.click('[data-form=register] button[type=submit]');
    await p.waitForSelector('[data-act=regNext]');
    const me = await api(p, 'GET', '/api/auth/me'); assert.equal(me.data.user.consent_version, '2026-12-v7');
    await p.click('[data-act=regNext]');
    assert.equal(await p.locator('.ax-consent').count(), 0, 'новому аккаунту экран согласия не нужен');
    cleanup.push({ ctx, p });
    ok('регистрация: галочка с трансграничной передачей обязательна, аккаунт создан с версией 2026-12-v7, экрана повторного согласия нет');
  }

  /* ---- 3. старый аккаунт (v6): после входа — экран согласия (kk/ru, 390/1280), кабинет закрыт до «Қабылдау» ---- */
  for (const [w, h, lang] of [[390, 844, 'kz'], [1280, 900, 'kz'], [390, 844, 'ru'], [1280, 900, 'ru']]) {
    const [ctx, p, phone] = await mk(w, h, lang);
    const email = `consent-old-${lang}${w}-${run}@example.com`;
    const r = await api(p, 'POST', '/api/auth/register', { email, password: PASS, role: 'parent', lang: lang === 'ru' ? 'ru' : 'kk', consent_version: '2026-11-v6', adult_confirmed: true });
    assert.equal(r.status, 201);
    await api(p, 'POST', '/api/auth/logout', {});
    await p.reload(); await p.waitForSelector('.mapview');
    await openAdult(p, phone); await p.waitForSelector('[data-form=login]');
    await p.fill('[name=email]', email); await p.fill('[name=password]', PASS);
    await p.click('[data-form=login] button[type=submit]');
    await p.waitForSelector('.ax-consent', { timeout: 8000 }).catch(async (e) => { await p.screenshot({ path: require('path').join(require('os').tmpdir(), 'consent-fail.png') }); console.log((await p.textContent('body')).replace(/\s+/g, ' ').slice(0, 800)); throw e; });
    const t = await p.textContent('.ax-consent');
    if (lang === 'ru') { assert.match(t, /Политика конфиденциальности обновлена/); assert.match(t, /только имя \(без фамилии\)/); assert.match(t, /трансграничную передачу данных/); }
    else { assert.match(t, /Құпиялылық саясаты жаңартылды/); assert.match(t, /тек атын \(тегінсіз\)/); assert.match(t, /трансшекаралық берілуіне/); }
    assert.equal(await p.locator('[data-act=addKid], .ax-kids, [data-form=addKid]').count(), 0, 'кабинет закрыт до согласия');
    assert.ok(await p.locator('.ax-consent [data-act=logout]').count(), 'можно выйти');
    await shot(p, `consent-${lang}-${w}`);
    const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, 'горизонтальная прокрутка');
    if (w === 390 && lang === 'kz') {
      await p.click('.ax-consent button[type=submit]'); await p.waitForSelector('.ax-consent .ax-err');   /* без галочек — нельзя */
      await p.check('.ax-consent [name=adult]'); await p.check('.ax-consent [name=consent]');
      await p.click('.ax-consent button[type=submit]');
      await p.waitForSelector('[data-act=logout]:not(.ax-consent *)'); await p.waitForFunction(() => !document.querySelector('.ax-consent'));
      const me = await api(p, 'GET', '/api/auth/me'); assert.equal(me.data.user.consent_version, '2026-12-v7');
      /* повторно не спрашивает */
      await p.reload(); await p.waitForSelector('.mapview'); await openAdult(p, phone); await p.waitForSelector('[data-act=logout]');
      assert.equal(await p.locator('.ax-consent').count(), 0);
      ok('старый аккаунт: после согласия — кабинет, версия 2026-12-v7, повторно не спрашивает');
      /* ---- 4. вход ребёнка по коду на этом же устройстве (здесь вошёл взрослый) — без экрана согласия ---- */
      /* группа учителя-аккаунта (кабинеты по ключу больше не создаются; так работает и на Preview) */
      const [tctx, tp] = await mk(1280, 900);
      assert.equal((await api(tp, 'POST', '/api/auth/register', { email: `consent-t-${run}@example.com`, password: PASS, role: 'teacher', lang: 'kk', consent_version: await tp.evaluate(() => TBAuth.consentVersion), adult_confirmed: true })).status, 201);
      const grp = (await api(tp, 'POST', '/api/groups', { name: 'Тест ' + run })).data.group;
      const ch = await api(tp, 'POST', '/api/children', { nickname: 'Тұлпар', avatar: 'at', group_id: grp.id });
      assert.equal(ch.status, 201);
      cleanup.push({ ctx: tctx, p: tp });
      const sp = { data: { space: { join_code: grp.join_code } } };
      const [kctx, k, kphone] = await mk(390, 844);
      await k.click(kphone ? '#sndBtnM' : '#sndBtn'); await k.waitForSelector('#sndp [data-space=join]');
      await k.click('#sndp [data-space=join]'); await k.fill('input[name=code]', sp.data.space.join_code); await k.press('input[name=code]', 'Enter');
      await k.waitForSelector('.ax-tile'); assert.equal(await k.locator('.ax-consent').count(), 0);
      await k.click('.ax-tile'); await k.waitForTimeout(800); assert.equal(await k.locator('.ax-consent').count(), 0, 'ребёнок по коду — без экрана согласия');
      await kctx.close();
      ok('ребёнок входит по коду группы без экрана согласия');
    }
    cleanup.push({ ctx, p });
  }
  ok('экран повторного согласия: kk/ru, 390/1280, без горизонтальной прокрутки, кабинет закрыт до согласия');

  /* ---- 5. /admin по email не открывается (email из ADMIN_EMAILS прав не даёт; id не в ADMIN_USER_IDS) ---- */
  {
    const { p } = cleanup[0];
    for (const u of ['/api/admin/me', '/api/admin/stats', '/api/admin/subscriptions', '/api/admin/accounts?email=con']) assert.equal((await api(p, 'GET', u)).status, 404, u);
    if (process.env.ADMIN_EMAIL_CHECK) {
      /* аккаунт с email, который был в старом ADMIN_EMAILS (только на Preview): регистрация → 404 → удаление */
      const [ctx, q] = await mk(1280, 900);
      const r = await api(q, 'POST', '/api/auth/register', { email: process.env.ADMIN_EMAIL_CHECK, password: PASS, role: 'teacher', lang: 'kk', consent_version: '2026-12-v7', adult_confirmed: true });
      if (r.status === 201) {
        assert.equal((await api(q, 'GET', '/api/admin/me')).status, 404);
        cleanup.push({ ctx, p: q });
        ok('аккаунт с email из старого ADMIN_EMAILS: /api/admin/* → 404');
      } else console.log('# ADMIN_EMAIL_CHECK: email уже зарегистрирован — пропуск (' + r.status + ')');
    }
    await p.goto(BASE + '/admin'); await p.waitForTimeout(800);
    assert.doesNotMatch(await p.textContent('body'), /Тарифті қосу|Белсенді жазылымдар/);
    ok('/admin и /api/admin/* для обычного аккаунта — 404 / «только для администраторов»');
  }

  /* ---- уборка: удаляем все тестовые аккаунты ---- */
  for (const { ctx, p } of cleanup) {
    const d = await api(p, 'DELETE', '/api/auth/account', { password: PASS });
    assert.equal(d.status, 200, 'удаление тестового аккаунта');
    await ctx.close();
  }
  ok(`тестовые аккаунты удалены (${cleanup.length})`);

  assert.deepEqual(errors, []);
  await browser.close();
  console.log(`1..${n}`);
})().catch((e) => { console.error(e); process.exit(1); });
