/* P3: аккаунты взрослых. Учитель регистрируется по email → «Менің топтарым» → привязывает группу по ключу → открывает её кабинет
   по сессии (без ключа: трек, задания) → вход через Google (заглушка Google на :8796): новый пользователь без галочек → #google-consent,
   с галочками → кабинет; ошибка → #google-fail; удаление Google-аккаунта без пароля. 360 px и 1920×1080.
   Нужен бэкенд с миграциями 0001–0005 и тестовыми настройками Google:
     npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1 \
       --binding GOOGLE_CLIENT_ID=test-client --binding GOOGLE_CLIENT_SECRET=test-secret \
       --binding GOOGLE_TOKEN_URL=http://127.0.0.1:8796/token --binding GOOGLE_AUTH_URL=http://127.0.0.1:8796/auth
     node tests/e2e/accounts.e2e.cjs     (BASE=http://127.0.0.1:8788) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { seedSpace } = require('./seed.cjs');
const http = require('node:http');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
const MOCK = 8796;
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const rnd = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

/* заглушка Google: /auth сразу возвращает на redirect_uri с кодом (код = данные пользователя), /token выдаёт id_token */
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
    return [ctx, p, phone];
  };
  const unlock = async (p, phone) => {
    await p.click(phone ? '#bnav [data-v=adults]' : '#adultBtn');
    await p.waitForSelector('[data-form=login], .ax-mygroups'); assert.equal(await p.locator('#fbAns, #axAns, .fb-sum, .ax-sum').count(), 0, 'примера для взрослых нет');
  };
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}`); };

  /* группа по ключу с ребёнком и заданием — как её создал учитель до аккаунта */
  const api = async (method, path, body, headers) => {
    const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': rnd(), ...(headers || {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json() };
  };
  const sp = await seedSpace('group', 'Шахмат клубы', 'puzzles');
  await api('POST', '/api/space/children', { nickname: 'Тұлпар', avatar: 'at' }, { 'x-space-key': sp.key });
  const ids = (await (await fetch(BASE + '/puzzles/fork-1.json')).json()).puzzles.slice(0, 5).map((x) => x[0]);
  await api('POST', '/api/space/homework', { theme: 'fork', level: 1, puzzle_ids: ids, due_at: Math.floor(Date.now() / 1000) + 86400 }, { 'x-space-key': sp.key });

  /* ---- 1. учитель (1920×1080): регистрация по email, привязка группы по ключу, кабинет группы по сессии ---- */
  const [tctx, t] = await mk(1920, 1080);
  await unlock(t, false); await t.waitForSelector('[data-form=login]');
  await t.click('[data-act=toReg]'); await t.click('[data-act=regRole][data-v=teacher]');
  const email = `t${Date.now()}@example.com`;
  await t.fill('[name=email]', email); await t.fill('[name=password]', 'correct-horse-9');
  await t.check('[name=adult]'); await t.check('[name=consent]');
  await t.click('[data-form=register] button[type=submit]'); await t.click('[data-act=regNext]'); await t.waitForSelector('.ax-mygroups');
  assert.equal(await t.textContent('.ax-mygroups h2'), 'Менің топтарым');
  ok('учитель зарегистрировался по email: кабинет с «Менің топтарым»');
  /* прежний кабинет по ключу: вход только по прямой ссылке /#key; «Аккаунтқа байланыстыру» — внутри кабинета */
  assert.equal(await t.locator('[data-act=toLink]').count(), 0, 'в аккаунте нет «Кілтпен байланыстыру»');
  await t.goto(BASE + '/?k=1#key'); await t.waitForSelector('#spKeyIn');
  assert.equal(await t.evaluate(() => location.hash), '', 'хеш убран из адреса');
  await t.fill('#spKeyIn', 'TAY-AAAA-BBBB-CCCC'); await t.press('#spKeyIn', 'Enter');
  await t.waitForSelector('.sp-msg.err');
  await t.fill('#spKeyIn', sp.key.toLowerCase()); await t.press('#spKeyIn', 'Enter'); await t.waitForSelector('[data-act=linkAcc]');
  assert.equal((await t.textContent('[data-act=linkAcc]')).trim(), 'Аккаунтқа байланыстыру');
  await t.click('[data-act=linkAcc]');
  await t.waitForFunction(() => /Аккаунтқа байланыстырылды/.test(document.querySelector('.sp').textContent));
  await t.click('.sp-top [data-act=back]'); await t.waitForSelector(`.ax-kid[data-gid="${sp.space.id}"]`);
  ok('прежний кабинет по ссылке /#key: неверный ключ — сообщение; верный — кабинет → «Аккаунтқа байланыстыру» → группа в «Менің топтарым»');
  await t.click(`.ax-kid[data-gid="${sp.space.id}"] [data-act=openKeyGroup]`); await t.waitForSelector('.sp-hwbox');
  assert.equal(await t.evaluate(() => localStorage.getItem('tb-space-key')), null, 'ключ на устройство не записан');
  assert.match(await t.textContent('.sp-hw .sp-hwh b'), /Айыр \(қос шабуыл\), 1-деңгей/);
  assert.equal(await t.locator('.sp-hw .sp-hwns').count(), 1, 'Тұлпар ещё не начинал');
  await noHScroll(t, 'кабинет группы 1920');
  await t.click('.sp-top [data-act=back]'); await t.waitForSelector('.ax-mygroups');
  ok('кабинет привязанной группы открыт по сессии (без ключа): задания и дети; «Артқа» — в аккаунт');
  await t.click('[data-act=logout]'); await t.waitForSelector('[data-form=login]');
  await tctx.close();

  /* ---- 2. «Мұғалімдерге» (Баптаулар) → регистрация учителя; «Кіру» → вход по email (телефон 360) ---- */
  const [c2, p2] = await mk(360, 740);
  await p2.click('#sndBtnM'); await p2.click('#sndp [data-space=teacher]');
  await p2.waitForSelector('[data-form=register]'); assert.equal(await p2.locator('[data-act=toKey], [data-act=toCreateT]').count(), 0, 'кабинета по ключу на выбор нет');
  await p2.click('[data-act=toLogin]'); await p2.waitForSelector('[data-form=login]');
  assert.equal(await p2.locator('#fbAns, #axAns, .ax-sum').count(), 0, 'примера для взрослых нет');
  await p2.fill('[name=email]', email); await p2.fill('[name=password]', 'correct-horse-9'); await p2.click('[data-form=login] button[type=submit]');
  await p2.waitForSelector(`.ax-kid[data-gid="${sp.space.id}"]`);
  await noHScroll(p2, 'кабинет учителя 360');
  ok('«Мұғалімдерге» → регистрация учителя (без кабинета по ключу), «Кіру» → вход по email, группа на месте (360 px)');
  await c2.close();

  /* ---- 3. Google: новый пользователь ---- */
  const [c3, p3] = await mk(360, 740);
  const gmail = `g${Date.now()}@example.com`;
  nextUser = { iss: 'https://accounts.google.com', aud: 'test-client', exp: Math.floor(Date.now() / 1000) + 600, email_verified: true, sub: 'g-' + Date.now(), email: gmail, name: 'Айгерім' };
  await unlock(p3, true); await p3.waitForSelector('[data-act=google]');
  await p3.click('[data-act=google]');   // с экрана входа: галочек нет
  await p3.waitForSelector('.ax-v2 .ax-err');   /* v2: роль не выбрана — шаг 1 «Кім үшін?» с просьбой */
  assert.match(await p3.textContent('.ax-err'), /екі белгіні/);
  assert.equal(await p3.evaluate(() => location.hash), '', 'хеш убран из адреса');
  ok('Google, новый пользователь без галочек: возврат на регистрацию с просьбой отметить обе');
  await p3.click('[data-act=regRole][data-v=teacher]');
  await p3.click('[data-act=google]'); await p3.waitForSelector('[data-form=register] .ax-err');
  ok('на регистрации Google без галочек не открывается');
  await p3.check('[name=adult]'); await p3.check('[name=consent]');
  await p3.click('[data-act=google]'); await p3.waitForSelector('.ax-mygroups, [data-act=regNext]'); if (await p3.locator('[data-act=regNext]').count()) await p3.click('[data-act=regNext]'); await p3.waitForSelector('.ax-mygroups');
  assert.match(await p3.textContent('.ax'), new RegExp(gmail.replace(/[.]/g, '\\.')));
  assert.equal(await p3.locator('[data-act=toPass]').count(), 0, 'без пароля нет «Құпия сөзді ауыстыру»');
  ok('Google, с галочками: аккаунт учителя создан, кабинет открыт');
  await p3.click('[data-act=toDelete]'); await p3.waitForSelector('[data-form=delete]');
  assert.equal(await p3.locator('#axDel').count(), 0, 'поле пароля не показывается');
  await p3.click('[data-form=delete] button[type=submit]'); await p3.waitForSelector('[data-form=login]');
  assert.equal((await api('GET', '/api/auth/me')).status, 401);
  ok('удаление аккаунта, созданного через Google, без пароля');
  /* ошибка Google (отказ на странице Google) */
  nextUser = null;
  await p3.click('[data-act=google]'); await p3.waitForSelector('[data-form=login] .ax-err');
  assert.match(await p3.textContent('.ax-err'), /Google арқылы кіру сәтсіз аяқталды/);
  ok('отказ на странице Google: «Google арқылы кіру сәтсіз аяқталды»');
  await c3.close();

  /* ---- 4. семья по ключу (прямая ссылка /#key) → «Аккаунтқа байланыстыру» → регистрация родителя → семья в «Менің отбасым» (P5) ---- */
  const fam = await seedSpace('family', 'Сейітовтер');
  const [c4, p4] = await mk(360, 740);
  await p4.goto(BASE + '/?k=1#key'); await p4.waitForSelector('#spKeyIn'); await p4.fill('#spKeyIn', fam.key); await p4.press('#spKeyIn', 'Enter'); await p4.waitForSelector('[data-act=linkAcc]');
  assert.equal((await p4.textContent('[data-act=linkAcc]')).trim(), 'Аккаунтпен кіріп, байланыстыру');
  assert.match(await p4.textContent('.sp-linkbox'), /отбасы кабинетіне аккаунт арқылы кіресіз/);
  await p4.click('[data-act=linkAcc]'); await p4.waitForSelector('[data-form=login]');
  await p4.click('[data-act=toReg]'); await p4.click('[data-act=regRole][data-v=parent]');
  await p4.fill('[name=email]', `f${Date.now()}@example.com`); await p4.fill('[name=password]', 'correct-horse-9');
  await p4.check('[name=adult]'); await p4.check('[name=consent]'); await p4.click('[data-form=register] button[type=submit]');
  await p4.waitForSelector('.sp-accnote, .sp-kid, .sp-name', { timeout: 20000 });
  await p4.waitForFunction(() => /Аккаунтқа байланыстырылды/.test(document.querySelector('.sp').textContent));
  assert.equal(await p4.evaluate(() => localStorage.getItem('tb-space-key')), null, 'ключ с устройства убран: вход через аккаунт');
  assert.equal(await p4.locator('[data-act=linkAcc]').count(), 0);
  await p4.click('.sp-top [data-act=back]'); await p4.waitForSelector('.ax-myfam');
  assert.match(await p4.textContent('.ax-myfam'), /Менің отбасым.*Сейітовтер/s);
  await noHScroll(p4, 'кабинет родителя 360');
  ok('семья по ключу: «Аккаунтпен кіріп, байланыстыру» → регистрация → семья привязана, ключ убран, «Менің отбасым»');
  await c4.close();

  mock.close();
  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join(' | '));
  ok('в консоли нет ошибок');
  await browser.close();
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e); mock.close(); process.exit(1); });
