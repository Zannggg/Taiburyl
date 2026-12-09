/* Сквозной тест фронта регистрации (Playwright, Chromium). Не входит в `npm test`.
   Запуск:  sh deploy.sh && npx wrangler d1 migrations apply taiburyl --local --persist-to .e2e-state
            npx wrangler pages dev deploy --port 8788 --persist-to .e2e-state --ip 127.0.0.1   (в другом окне)
            node tests/e2e/auth.e2e.cjs
   Нужны: пакет playwright и его Chromium; код доступа вставляется через wrangler d1 execute в ту же папку состояния. */
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const BASE = process.env.BASE || 'http://127.0.0.1:8788';
const STATE = process.env.STATE || '.e2e-state';
const run = Date.now().toString(36);
const PASS = 'correct-horse-9';
let n = 0;
const ok = (m) => console.log(`ok ${++n} - ${m}`);

async function unlock(p) {
  await p.click('#bnav [data-v=adults]');
  await p.waitForSelector('[data-form=login], [data-act=logout]');
  assert.equal(await p.locator('#fbAns, #axAns, .fb-sum, .ax-sum').count(), 0, 'примера для взрослых нет');
}
async function register(p, role, email) {
  await unlock(p);
  await p.click('[data-act=toReg]');
  await p.click(`[data-act=regRole][data-v=${role === 'teacher' ? 'teacher' : 'parent'}]`);   /* v2: шаг 1 «Кім үшін?» */
  await p.fill('[name=email]', email);
  await p.fill('[name=password]', PASS);
  await p.check('[name=adult]'); await p.check('[name=consent]');
  await p.click('[data-form=register] button[type=submit]');
  await p.waitForSelector('[data-act=regNext]'); await p.click('[data-act=regNext]');                 /* v2: шаг 3 «Аккаунт ашылды» */
}
const api = (p, path) => p.evaluate(async (u) => (await fetch(u)).json(), path);
async function doLegend(p) { /* проходит первую легенду: сохраняет прогресс как обычный ребёнок */
  await p.click('#bnav [data-v=tales]');
  await p.click('.tabs [data-tab="1"]');
  await p.click('.lgrid [data-l="0"]');
  for (let i = 0; i < 40 && !(await p.locator('#legDone').count()); i++) await p.click('#lNext');
  await p.click('#legDone');
}

(async () => {
  const browser = await chromium.launch();
  /* регистрация по email выключена по умолчанию (REGISTRATION_OVERRIDE=false); этот тест включает флаг сам, подменяя строку в auth.js на лету */
  const newCtx = browser.newContext.bind(browser);
  /* локально — случайный IP на контекст (как в остальных e2e): иначе повторные прогоны упираются в лимит регистраций с одного IP */
  const rip = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;
  browser.newContext = async (o) => {
    const c = await newCtx(/^http:\/\/127\./.test(BASE) ? { ...o, extraHTTPHeaders: { 'cf-connecting-ip': rip(), ...((o && o.extraHTTPHeaders) || {}) } } : o);
    await c.route('**/auth.js', async (r) => { const res = await r.fetch(); const body = (await res.text()).replace('const REGISTRATION_OVERRIDE=false;', 'const REGISTRATION_OVERRIDE=true;'); await r.fulfill({ response: res, body }); });
    return c;
  };
  const errors = [];
  const ctxP = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
  await ctxP.addInitScript(() => {
    if (!localStorage.getItem('tb-prog')) { localStorage.setItem('tb-prog', JSON.stringify({ done: ['board', 'rook'] })); localStorage.setItem('tb-pz', JSON.stringify(['m6'])); }
  });
  const p = await ctxP.newPage();
  p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|ERR_NAME|ERR_INTERNET|status of 4\d\d|ERR_INTERNET_DISCONNECTED/.test(m.text() + (m.location().url || ''))) errors.push(m.text() + ' @' + m.location().url); });
  const reqs = []; p.on('request', (r) => reqs.push(r.url()));

  /* 1. гость: ни одного запроса к /api при загрузке, кнопка видна на localhost */
  await p.goto(BASE + '/');
  await p.waitForSelector('.mapview');
  assert.equal(reqs.filter((u) => u.includes('/api/')).length, 0); ok('гость не ходит в /api при загрузке');
  assert.ok(await p.locator('#bnav [data-v=adults]').isVisible()); ok('кнопка «Ересектерге» видна (localhost)');
  const noH = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(noH); ok('нет горизонтальной прокрутки на 360 px');

  /* 2. «Ересектерге» открывает вход сразу, без примера (P4) */
  await unlock(p); await p.waitForSelector('[data-form=login]'); ok('«Ересектерге»: сразу экран входа, примера нет');
  await p.click('[data-act=exit]');

  /* 3. регистрация родителя, первый ребёнок, перенос гостя */
  const pe = `parent-${run}@example.com`;
  await register(p, 'parent', pe);
  await p.waitForSelector('[data-form=addKid]'); ok('регистрация родителя → кабинет с формой первого ребёнка');
  await p.click('[data-form=addKid] [data-namefill="Арлан"]');
  await p.click('[data-form=addKid] [data-av=burkit]');
  await p.click('[data-form=addKid] button[type=submit]');
  await p.waitForSelector('#axTrYes'); ok('предложено перенести гостевой прогресс');
  await p.click('#axTrYes');
  await p.waitForSelector('.ax-kid');
  const kids = (await api(p, '/api/children')).children;
  assert.equal(kids.length, 1); assert.equal(kids[0].nickname, 'Арлан'); assert.equal(kids[0].avatar, 'burkit');
  const moved = (await api(p, '/api/progress?child_id=' + kids[0].id)).items;
  assert.deepEqual(moved.map((i) => i.aul_id + '/' + i.task_id).sort(), ['chess.board/lesson', 'chess.rook/lesson', 'tasks.chess/m6'].sort()); ok('гостевой прогресс перенесён на ребёнка');
  assert.equal(await p.evaluate(() => localStorage.getItem('tb-prog')), JSON.stringify({ done: ['board', 'rook'] })); ok('гостевой localStorage не тронут');

  /* 4. «Играть»: прогресс ребёнка виден, новый шаг уходит на сервер, после перезагрузки на месте */
  await p.click('[data-act=play]');
  await p.waitForSelector('.mapview');
  assert.match(await p.locator('#whoChip').textContent(), /Арлан/); ok('выбран ребёнок, ник в шапке');
  await doLegend(p);
  await p.waitForTimeout(1200);
  const after = (await api(p, '/api/progress?child_id=' + kids[0].id)).items.map((i) => i.aul_id);
  assert.ok(after.some((a) => a.startsWith('legends.'))); ok('новая легенда ребёнка сохранена на сервере');
  assert.equal(await p.evaluate(() => localStorage.getItem('tb-leg')), null); ok('прогресс ребёнка не попал в гостевой tb-leg');
  await p.reload(); await p.waitForSelector('#whoChip:not([hidden])');
  assert.match(await p.locator('#whoChip').textContent(), /Арлан/);
  await p.goto(BASE + '/?x=1#parent'); await p.waitForSelector('.prows .crow');
  const rows = await p.locator('.prows .crow .v').allTextContents();
  assert.match(rows[0], /^2\//); assert.match(rows[3], /^1\//); assert.match(rows[4], /^1\//); ok('после перезагрузки прогресс ребёнка с сервера на месте (уроки 2, легенды 1, задачи 1)');

  /* «Кто играет?»: переключение на гостя и обратно, без ухода на чужие экраны */
  await p.click('#whoChip'); await p.click('[data-pick=""]');
  assert.match(await p.locator('#whoChip').textContent(), /Кім ойнайды/); assert.equal(await p.locator('.mapview').count(), 1);
  await p.click('#whoChip'); await p.click('.ax-tile'); await p.waitForTimeout(300);
  assert.match(await p.locator('#whoChip').textContent(), /Арлан/); ok('«Кто играет?»: гость ↔ ребёнок');

  /* 5. офлайн: игра идёт, очередь уходит позже */
  await ctxP.setOffline(true);
  await p.click('#bnav [data-v=path]');
  await p.click('#bnav [data-v=tales]');
  await p.click('.tabs [data-tab="1"]');
  await p.click('.lgrid [data-l="1"]');
  for (let i = 0; i < 40 && !(await p.locator('#legDone').count()); i++) await p.click('#lNext');
  await p.click('#legDone');
  await p.waitForTimeout(600);
  const offItems = (await ctxP.pages()[0].evaluate(() => JSON.parse(localStorage.getItem('tb-sync:' + JSON.parse(localStorage.getItem('tb-active')).id)).dirty.length));
  assert.ok(offItems >= 1); ok('офлайн: запись ждёт в очереди, ошибок ребёнок не видит');
  assert.equal(await p.locator('.ax-err,.toast.on:has-text("Error")').count(), 0);
  await ctxP.setOffline(false);
  await p.evaluate(() => window.dispatchEvent(new Event('online')));
  await p.waitForTimeout(1500);
  const q = await p.evaluate(() => JSON.parse(localStorage.getItem('tb-sync:' + JSON.parse(localStorage.getItem('tb-active')).id)).dirty.length);
  assert.equal(q, 0); ok('связь вернулась: очередь отправлена');

  /* 6. код доступа */
  /* случайный код: два последних символа времени совпадали с кодом прошлого прогона (UNIQUE) */
  const code = 'ABCD' + Array.from({ length: 8 }, () => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 31)]).join('');
  execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--command',
    `INSERT INTO access_codes(id,code,plan) VALUES('e2e-${run}','${code}','family_month')`], { stdio: 'ignore' });
  await unlock(p);
  await p.fill('[data-form=redeem] [name=code]', code);
  await p.click('[data-form=redeem] button[type=submit]');
  await p.waitForSelector('.ax-plans'); ok('код доступа принят, активный план показан');
  assert.equal((await api(p, '/api/access/me')).full_access, true);
  await p.fill('[data-form=redeem] [name=code]', code);
  await p.click('[data-form=redeem] button[type=submit]');
  await p.waitForSelector('.ax-err'); ok('повторный код: понятная ошибка');

  /* 7. выход / вход / смена пароля */
  await p.click('[data-act=logout]');
  await p.waitForSelector('[data-form=login]');
  assert.equal(await p.evaluate(() => localStorage.getItem('tb-active')), null); ok('выход: ребёнок снят, кэш очищен');
  await p.fill('[name=email]', pe); await p.fill('[name=password]', 'wrong-pass-1');
  await p.click('[data-form=login] button[type=submit]');
  await p.waitForSelector('.ax-err'); ok('неверный пароль: сообщение');
  await p.fill('[name=password]', PASS); await p.click('[data-form=login] button[type=submit]');
  await p.waitForSelector('[data-act=toPass]'); ok('вход');
  await p.click('[data-act=toPass]');
  await p.fill('[name=cur]', PASS); await p.fill('[name=npw]', PASS + 'x');
  await p.click('[data-form=password] button[type=submit]');
  await p.waitForSelector('.ax-ok'); ok('смена пароля');

  /* 8. учитель: группа, ребёнок, вход по коду в другом браузере */
  const ctxT = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
  const t = await ctxT.newPage();
  t.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
  await t.goto(BASE + '/'); await t.click('[data-lp="kids"]'); await t.click('#tutSkip'); await t.waitForSelector('.mapview');
  await register(t, 'teacher', `teacher-${run}@example.com`);
  await t.waitForSelector('[data-form=addGroup]'); ok('регистрация учителя → кабинет групп');
  await t.fill('[data-form=addGroup] [name=gname]', '3Б');
  await t.click('[data-form=addGroup] button[type=submit]');
  /* P5: группа аккаунта сразу открывается в новом кабинете, без ключа */
  await t.waitForSelector('#spCodeBig');
  const join = (await t.locator('#spCodeBig').textContent()).trim();
  assert.match(join, /^[2-9A-Z]{6}$/); ok('код группы показан крупно: ' + join);
  assert.equal(await t.locator('#spKey, [data-act=linkAcc]').count(), 0, 'ключа и «Аккаунтқа байланыстыру» нет');
  assert.match(await t.textContent('.sp-accnote'), /Бұл топ сіздің аккаунтыңызда/);
  assert.match(await t.textContent('.sp-codebox'), /Кодты тек өз тобыңыздың балаларына беріңіз/);
  ok('группа аккаунта: новый кабинет, ключа нет, код — для детей');
  await t.click('form[data-form=addKid] [data-namefill="Самал"]'); await t.click('form[data-form=addKid] [data-av=tulpar]');
  await t.click('form[data-form=addKid] button[type=submit]');
  await t.waitForSelector('.sp-kid'); ok('учитель добавил ребёнка в группу');

  const ctxK = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
  const k = await ctxK.newPage();
  k.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
  await k.goto(BASE + '/'); await k.click('[data-lp="kids"]'); await k.click('#tutSkip'); await k.waitForSelector('.mapview');
  /* дети входят через «Кодпен кіру» (space.js); старый «Топқа кіру» скрыт */
  await k.click('#sndBtnM'); await k.click('#sndp [data-space=join]');
  await k.fill('input[name=code]', 'ZZZZZZ'); await k.press('input[name=code]', 'Enter');
  await k.waitForSelector('.sp-msg.err'); assert.match(await k.locator('.sp-msg.err').textContent(), /код/i); ok('неверный код группы: мягкое сообщение');
  await k.fill('input[name=code]', join.toLowerCase()); await k.press('input[name=code]', 'Enter');
  await k.waitForSelector('.ax-tile');
  await k.click('.ax-tile');
  await k.waitForSelector('.mapview'); ok('вход группы по коду, выбран ник');
  await doLegend(k);
  await k.waitForTimeout(1200);
  await t.reload(); await t.waitForSelector('.mapview');
  await unlock(t);
  await t.click('[data-act=openKeyGroup]');
  await t.waitForSelector('.sp-kid');
  assert.match(await t.textContent('.sp-kid'), /Самал/); ok('учитель снова открывает группу из аккаунта и видит ребёнка');
  /* группа учителя с аккаунтом: токен устройства живёт 4 часа */
  const dev = await k.evaluate(() => JSON.parse(localStorage.getItem('tb-dev')));
  assert.ok(dev && dev.exp - Date.now() <= 4 * 3600 * 1000 + 60000, 'токен группы учителя — не дольше 4 часов'); ok('токен группы учителя с аккаунтом — 4 часа');
  await k.evaluate(() => { const g = JSON.parse(localStorage.getItem('tb-dev')); g.exp = Date.now() + 1500; localStorage.setItem('tb-dev', JSON.stringify(g)); });
  await k.waitForTimeout(1700); await k.reload(); await k.waitForSelector('.mapview');
  assert.equal(await k.evaluate(() => localStorage.getItem('tb-dev')), null);
  ok('сеанс группы истёк: код нужно ввести снова');

  /* 9. удаление аккаунта родителя */
  await p.click('[data-act=exit]'); await unlock(p);
  await p.click('[data-act=toDelete]');
  await p.fill('[name=dpw]', 'wrong'); await p.click('[data-form=delete] button[type=submit]');
  await p.waitForSelector('.ax-err'); ok('удаление: неверный пароль не удаляет');
  await p.fill('[name=dpw]', PASS + 'x'); await p.click('[data-form=delete] button[type=submit]');
  await p.waitForSelector('.ax-ok'); ok('аккаунт удалён');
  assert.equal(await p.evaluate(() => localStorage.getItem('tb-prog')), JSON.stringify({ done: ['board', 'rook'] })); ok('после удаления гостевой прогресс на месте');

  /* 10. русский язык: ключевые экраны */
  await p.click('[data-act=exit]'); await p.click('#sndBtnM'); await p.click('#sndp [data-lg=ru]'); await p.keyboard.press('Escape');
  await p.click('#bnav [data-v=adults]');
  await p.waitForSelector('[data-form=login]'); assert.equal(await p.locator('h1').textContent(), 'Вход'); assert.equal(await p.locator('#axAns, .ax-sum').count(), 0);
  ok('русская версия: «Ересектерге» сразу открывает «Вход», без примера');

  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join('\n'));
  ok('нет ошибок в консоли и нарушений CSP');
  await browser.close();
  console.log(`\nвсе проверки пройдены: ${n}`);
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
