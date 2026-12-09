/* Роль «Өзім үшін / Для себя» (миграция 0007). Устройство А (1920×1080): гость решил задачи и прошёл тест → регистрация «для себя» →
   «Перенести прогресс?» → «Менің прогресім» (уровень, слабые темы, решено, история), трек «Ойнай аламын». Устройство Б (360): вход по email —
   тот же прогресс и серия; отчёт теста с Б виден на А. Смена роли (учитель и обратно) без потери прогресса. Вход через Google с ролью «для себя».
   Удаление аккаунта. Нужен бэкенд с миграциями 0001–0007 и тестовыми настройками Google (как для accounts.e2e.cjs):
     npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1 \
       --binding GOOGLE_CLIENT_ID=test-client --binding GOOGLE_CLIENT_SECRET=test-secret \
       --binding GOOGLE_TOKEN_URL=http://127.0.0.1:8796/token --binding GOOGLE_AUTH_URL=http://127.0.0.1:8796/auth
     node tests/e2e/self.e2e.cjs     (BASE=http://127.0.0.1:8788, SHOTS=папка для скриншотов — по желанию) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
const SHOTS = process.env.SHOTS || '';
const MOCK = 8796;
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const rnd = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const PASS = 'correct-horse-9';

let nextUser = null;
const mock = http.createServer((req, res) => {
  const u = new URL(req.url, `http://127.0.0.1:${MOCK}`);
  if (u.pathname === '/auth') {
    const to = new URL(u.searchParams.get('redirect_uri'));
    to.searchParams.set('state', u.searchParams.get('state'));
    if (nextUser) to.searchParams.set('code', b64u(nextUser)); else to.searchParams.set('error', 'access_denied');
    res.writeHead(302, { location: to.toString() }); res.end(); return;
  }
  let body = ''; req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const f = new URLSearchParams(body);
    const cl = JSON.parse(Buffer.from(f.get('code') || 'e30', 'base64url').toString());
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id_token: `${b64u({ alg: 'RS256' })}.${b64u(cl)}.sig` }));
  });
});

(async () => {
  await new Promise((r) => mock.listen(MOCK, '127.0.0.1', r));
  const ids = (await (await fetch(BASE + '/puzzles/fork-1.json')).json()).puzzles.slice(0, 2).map((x) => x[0]);
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h, seed) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone, extraHTTPHeaders: { 'cf-connecting-ip': rnd() } });
    await ctx.addInitScript((s) => {
      if (sessionStorage.getItem('s0')) return;
      sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1');
      if (s) Object.keys(s).forEach((k) => localStorage.setItem(k, s[k]));
    }, seed || null);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.mapview');
    return [ctx, p, phone];
  };
  /* v2: в треке задач на телефоне профиль — круглая аватарка в шапке (#avM); в сказках — пункт нижнего меню */
  const openAdult = async (p, phone) => { if (!phone) return p.click('#adultBtn'); await p.waitForSelector('#avM:not([hidden]), #bnav [data-v=adults]'); await p.click((await p.locator('#avM:not([hidden])').count()) ? '#avM' : '#bnav [data-v=adults]'); };
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}`); };
  const shot = async (p, name, full) => { if (!SHOTS) return; await p.waitForTimeout(700); if (full) await p.addStyleTag({ content: '.bnav{position:static!important}' }); await p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: !!full }); };
  const today = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const yest = (() => { const d = new Date(Date.now() - 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();

  /* ---- 1. устройство А (1920): гостевой прогресс → регистрация «для себя» → перенос ---- */
  const seed = {
    'tb-pt': JSON.stringify({ 'fork-1': { [ids[0]]: 3, [ids[1]]: 2 } }),
    'tb-ts': JSON.stringify([{ t: Math.floor(Date.now() / 1000) - 3600, r: 1150, n: 6, m: 12, ms: 400, th: { fork: 1, pin: 0 }, up: 0, d: null }]),
    'tb-streak': JSON.stringify({ last: yest, n: 2 }),
  };
  const [actx, a] = await mk(1920, 1080, seed);
  await openAdult(a, false); await a.waitForSelector('[data-form=login]');
  await a.click('[data-act=toReg]'); await a.waitForSelector('[data-act=regRole]');
  const roles = await a.$$eval('[data-act=regRole] b', (b) => b.map((x) => x.textContent.trim()));
  assert.deepEqual(roles, ['Өзім үшін', 'Балам үшін', 'Мен мұғаліммін']);   /* v2: шаг 1 «Кім үшін?» — три карточки */
  await a.click('[data-act=regRole][data-v=self]'); await a.waitForSelector('[data-form=register]');
  assert.match(await a.textContent('[data-form=register]'), /Мен 18 жаста немесе одан үлкенмін/);
  const email = `s${Date.now()}@example.com`;
  await a.fill('[name=email]', email); await a.fill('[name=password]', PASS);
  await a.check('[name=adult]'); await a.check('[name=consent]');
  await a.click('[data-form=register] button[type=submit]');
  await a.waitForSelector('.ax-selftr');
  assert.match(await a.textContent('.ax-selftr'), /Прогресті аккаунтқа көшіру керек пе\?.*орындалғаны: 3/s);
  ok('регистрация «Өзім үшін»: три роли, подсказка; сразу «Прогресті аккаунтқа көшіру керек пе?» (2 задачи + 1 тест)');
  assert.equal(await a.locator('[data-act=regNext]').count(), 1, 'v2: после регистрации — «Аккаунт ашылды»');
  await a.click('#axTrYes');
  await a.waitForSelector('.ax-selftr', { state: 'detached' });
  await a.click('[data-act=regNext]'); await a.click('[data-act=goal][data-v=better]'); await a.click('[data-act=onbLater]');   /* онбординг: цель → тест «Кейін» */
  await a.waitForSelector('.pz-dash');
  await a.waitForFunction(() => /1150/.test((document.querySelector('.pz-dash') || {}).textContent || ''));
  await openAdult(a, false);
  await a.waitForFunction(() => /≈1150/.test((document.querySelector('.ax-melvl') || {}).textContent || ''));
  const me = await a.textContent('.ax-me');
  assert.match(me, /Профиль/);   /* v2: «Менің прогресім» → «Профиль» */ assert.match(me, /Сәлем!/); assert.doesNotMatch(me, /Мен\b/);
  assert.match(me, /Деңгей.*≈1150/s); assert.match(await a.textContent('.ax-st:nth-child(2) b'), /^2$/);   /* v2: «Шешілді» — в ряду показателей профиля */
  assert.match(me, /Әлсіз тақырыптар/); assert.equal(await a.locator('[data-act=meTheme][data-th=pin]').count(), 1, 'слабая тема из теста — «Байлау»');
  assert.equal(await a.locator('.ax-mehist li').count(), 1);
  assert.equal(await a.evaluate(() => localStorage.getItem('tb-track')), 'puzzles', 'после регистрации — трек «Ойнай аламын»');
  assert.equal(await a.locator('.ax-kids .ax-kid [data-act=play]').count(), 0, 'детей и кабинета родителя нет');
  const srv = await a.evaluate(async () => { const me = (await (await fetch('/api/auth/me')).json()).user; const p = await (await fetch('/api/progress?child_id=' + me.self_child_id)).json(); return { role: me.role, items: p.items.map((i) => i.aul_id + '/' + i.task_id) }; });
  assert.equal(srv.role, 'self');
  assert.ok(srv.items.includes(`pz.fork-1/${ids[0]}`) && srv.items.includes(`pz.fork-1/${ids[1]}`), 'задачи гостя на сервере');
  assert.equal(srv.items.filter((x) => x.startsWith('st.days/')).length, 2, 'серия гостя (2 дня) на сервере');
  ok('перенос → главная трека с ≈1150; «Менің прогресім» — ≈1150, слабая тема, решено 2, история 1; на сервере задачи и дни серии; трек «Ойнай аламын»');
  await shot(a, 'self-me-1920');
  await a.click('[data-act=exit]'); await a.waitForSelector('#adultBtn:not([hidden])');
  assert.equal((await a.textContent('#adultBtn')).trim(), 'Профиль', 'во взрослой оболочке: «Кіру», после входа — «Профиль»');
  assert.ok(await a.locator('#whoChip').isHidden(), '«Кім ойнайды?» не показывается');
  assert.ok(await a.locator('.pz-dash').count() >= 1 || await a.locator('.mapview').count() >= 1);
  ok('во взрослой оболочке кнопка «Профиль» вместо «Ересектерге», выбора ребёнка нет');

  /* ---- 2. устройство Б (360): вход — тот же прогресс; переноса нет (гостевого прогресса нет) ---- */
  const [bctx, b] = await mk(360, 780);
  await openAdult(b, true); await b.waitForSelector('[data-form=login]');
  await b.fill('[name=email]', email); await b.fill('[name=password]', PASS);
  await b.click('[data-form=login] button[type=submit]');
  await b.waitForSelector('.pz-dash'); assert.equal(await b.evaluate(() => localStorage.getItem('tb-track')), 'puzzles', 'первый вход на устройстве — трек «Ойнай аламын»');
  await openAdult(b, true);
  await b.waitForFunction(() => /≈1150/.test((document.querySelector('.ax-melvl') || {}).textContent || ''));
  assert.equal(await b.locator('.ax-selftr').count(), 0, 'переноса нет: гостевого прогресса на Б нет');
  assert.match(await b.textContent('.ax-st:nth-child(2) b'), /^2$/);
  await b.waitForFunction(() => { try { return Object.keys(localStorage).some((k) => k.startsWith('tb-cl:') && JSON.parse(JSON.parse(localStorage.getItem(k))['tb-streak'] || 'null').n === 2); } catch (e) { return false; } });
  await noHScroll(b, '«Менің прогресім» 360');
  await shot(b, 'self-me-360', true);
  ok('устройство Б (360): вход по email — уровень, решено и серия (2 дня) те же');
  /* отчёт теста на Б уходит на сервер и виден на А */
  await b.evaluate(() => window.TBTrainer.extra().onAssessment({ rating: 1300, solved: 8, total: 12, themes: { fork: 1, skewer: 0 } }));
  await b.waitForFunction(() => /≈1300/.test((document.querySelector('.ax-melvl') || {}).textContent || ''));
  await a.reload(); await a.waitForSelector('#adultBtn:not([hidden])'); await openAdult(a, false);
  await a.waitForFunction(() => /≈1300/.test((document.querySelector('.ax-melvl') || {}).textContent || ''));
  assert.equal(await a.locator('.ax-mehist li').count(), 2);
  const hist = await a.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith('tb-cl:')); return JSON.parse(JSON.parse(localStorage.getItem(k))['tb-ts']).map((h) => h.r); });
  assert.deepEqual(hist, [1150, 1300], 'история теста «Талдау» на А — с сервера');
  ok('синхронизация: тест на Б (≈1300) виден на А в «Менің прогресім» и в истории теста');

  /* ---- 3. смена роли на А: учитель и обратно, прогресс на месте ---- */
  await a.click('[data-act=roleOpen]'); await a.waitForSelector('[data-form=role]');
  assert.match(await a.textContent('[data-form=role]'), /Прогресіңіз сақталады/);
  await a.click('[data-name=nrole][data-v=teacher]'); await a.click('[data-form=role] button[type=submit]');
  await a.waitForSelector('.ax-mygroups'); assert.match(await a.textContent('.ax'), /Рөл өзгертілді/);
  assert.equal((await a.textContent('#adultBtn').catch(() => '')).trim() === 'Менің прогресім', false);
  await a.fill('[name=gname]', 'Клуб'); await a.click('[data-form=addGroup] button[type=submit]');
  await a.waitForFunction(() => window.TBSpace && document.querySelector('.sp, .ax-mygroups'));
  await a.goto(BASE + '/'); await a.waitForSelector('#adultBtn:not([hidden])'); await openAdult(a, false); await a.waitForSelector('.ax-mygroups');
  await a.click('[data-act=roleOpen]'); await a.click('[data-name=nrole][data-v=self]'); await a.click('[data-form=role] button[type=submit]');
  await a.waitForSelector('[data-form=role] .ax-err'); assert.match(await a.textContent('[data-form=role] .ax-err'), /Рөлді өзгерту үшін алдымен топтарды өшіріңіз\./);
  await a.evaluate(async () => { const g = (await (await fetch('/api/groups')).json()).groups; for (const x of g) await fetch('/api/groups/' + x.id, { method: 'DELETE' }); });
  await a.click('[data-form=role] button[type=submit]');
  await a.waitForFunction(() => /≈1300/.test((document.querySelector('.ax-melvl') || {}).textContent || ''));
  assert.match(await a.textContent('.ax-st:nth-child(2) b'), /^2$/);   /* v2: «Шешілді» — в ряду показателей профиля */
  ok('смена роли: учитель (группы) → запрет с группой → «Өзім үшін» после удаления групп, прогресс на месте');

  /* ---- 4. вход через Google с ролью «для себя»: имя из Google в приветствии ---- */
  const [gctx, g] = await mk(1920, 1080);
  await openAdult(g, false); await g.waitForSelector('[data-form=login]'); await g.click('[data-act=toReg]');
  await g.click('[data-act=regRole][data-v=self]'); await g.waitForSelector('[data-act=google]');
  await g.check('[name=adult]'); await g.check('[name=consent]');
  nextUser = { iss: 'https://accounts.google.com', aud: 'test-client', exp: Math.floor(Date.now() / 1000) + 600, email_verified: true, sub: 'g-' + Date.now(), email: `g${Date.now()}@gmail.com`, name: 'Айгерім Ахметова' };
  await g.click('[data-act=google]');
  await g.waitForSelector('[data-act=regNext]'); await g.click('[data-act=regNext]'); await g.click('[data-act=goal][data-v=tour]'); await g.click('[data-act=onbLater]');   /* v2: новый Google-аккаунт — онбординг */
  await g.waitForSelector('.pz-dash'); await openAdult(g, false);
  await g.waitForSelector('.ax-me');
  assert.match(await g.textContent('.ax-me'), /Сәлем, Айгерім!/);
  assert.match(await g.textContent('.ax-me'), /Деңгейіңізді білу үшін тест өтіңіз/);
  assert.equal(await g.evaluate(() => localStorage.getItem('tb-track')), 'puzzles');
  ok('Google: роль «Өзім үшін» при первом входе — «Сәлем, Айгерім!», «Деңгейіңізді білу үшін тест өтіңіз»');
  await gctx.close();

  /* ---- 5. удаление аккаунта на Б: весь прогресс удаляется ---- */
  await b.click('[data-act=toDelete]'); await b.waitForSelector('[data-form=delete]');
  assert.match(await b.textContent('[data-form=delete]'), /Аккаунт және сіздің бүкіл прогресіңіз \(есептер, дебюттер, тесттер\) біржола өшіріледі\./);
  await b.fill('[name=dpw]', PASS); await b.click('[data-form=delete] button[type=submit]');
  await b.waitForSelector('[data-form=login]'); assert.match(await b.textContent('.ax'), /Аккаунт өшірілді/);
  assert.equal(await b.evaluate(() => Object.keys(localStorage).filter((k) => /^tb-(sync|cl|sq|sa):|^tb-active$/.test(k)).length), 0, 'кэш профиля на устройстве удалён');
  const after = await fetch(BASE + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': rnd(), origin: BASE }, body: JSON.stringify({ email, password: PASS }) });
  assert.equal(after.status, 401, 'аккаунта больше нет');
  ok('удаление аккаунта «для себя»: текст про весь прогресс, кэш на устройстве очищен, вход невозможен');

  /* ---- 6. экран регистрации 360: три роли помещаются ---- */
  const [rctx, r] = await mk(360, 780);
  await openAdult(r, true); await r.waitForSelector('[data-form=login]'); await r.click('[data-act=toReg]');
  await noHScroll(r, 'регистрация 360, шаг 1');
  const tall = await r.$$eval('[data-act=regRole]', (b) => b.map((x) => x.getBoundingClientRect().height));
  assert.ok(Math.min(...tall) >= 44, 'карточки не ниже 44 px');
  await r.click('[data-act=regRole][data-v=self]'); await noHScroll(r, 'регистрация 360, шаг 2'); await shot(r, 'self-register-360');
  ok('регистрация 360: три карточки «Кім үшін?», форма без горизонтальной прокрутки');
  await rctx.close(); await actx.close(); await bctx.close();

  mock.close();
  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join(' | '));
  ok('в консоли нет ошибок');
  await browser.close();
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e); mock.close(); process.exit(1); });
