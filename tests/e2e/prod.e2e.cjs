/* Production-хосты (P3): регистрация взрослых открыта (email + пароль и Google), но гость при загрузке не делает ни одного запроса к /api;
   кнопка «Ересектерге» ведёт к родительской проверке, потом ко входу с кнопкой «Google арқылы кіру»; старый «Топқа кіру» скрыт
   (дети входят только через «Кодпен кіру»); в подвале есть ссылки на политику и лицензии.
   Запуск: sh deploy.sh && (cd deploy && python3 -m http.server 8765) &   PORT=8765 node tests/e2e/prod.e2e.cjs
   Хосты taiburyl.com и www.taiburyl.com направляются на 127.0.0.1 через host-resolver-rules. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const PORT = process.env.PORT || '8765';
/* taiburyl-app.pages.dev браузер принудительно открывает по https (домен .dev), поэтому его проверяем по списку PROD_HOSTS в auth.js */
const HOSTS = ['taiburyl.com', 'www.taiburyl.com'];
const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../auth.js'), 'utf8');
assert.ok(/const REGISTRATION_OVERRIDE=true;/.test(src) && /if\(!REGISTRATION_ENABLED\)return;/.test(src), 'регистрация взрослых должна быть включена на всех хостах');
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

(async () => {
  const browser = await chromium.launch({ args: [`--host-resolver-rules=${HOSTS.map((h) => `MAP ${h} 127.0.0.1`).join(',')}`] });
  const errors = [];
  for (const host of HOSTS) for (const [name, w, h] of [['1440', 1440, 900], ['390', 390, 844]]) {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone });
    await ctx.addInitScript(() => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); });
    const p = await ctx.newPage();
    const reqs = []; p.on('request', (r) => reqs.push(r.url()));
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
    await p.goto(`http://${host}:${PORT}/`); await p.waitForSelector('.mapview'); await p.waitForTimeout(500);
    const tag = `${host} ${name}px`;
    assert.deepEqual(reqs.filter((u) => /\/api\//.test(u)), [], `${tag}: гость делает запросы к /api`);
    assert.equal(await p.locator('#axHomeGroup').count(), 0, `${tag}: старый «Топқа кіру» должен быть скрыт`);
    if (phone) assert.deepEqual(await p.locator('#bnav button').allTextContents().then((a) => a.map((x) => x.trim())), ['Жол', 'Ойын', 'Ертегілер', 'Ересектерге'], `${tag}: нижнее меню`);
    else assert.ok(await p.locator('#adultBtn').isVisible(), `${tag}: кнопка «Ересектерге»`);
    ok(`${tag}: гость без запросов к /api, вход для взрослых виден, «Топқа кіру» скрыт`);
    /* флаг Google с сервера (GET /api/auth/config): сначала ключей нет — кнопки нет нигде, потом ключи есть — кнопка появляется */
    let google = false;
    await p.route('**/api/auth/config', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ google }) }));
    await p.click(phone ? '#bnav [data-v=adults]' : '#adultBtn');
    await p.waitForSelector('[data-form=login]');
    assert.equal(await p.locator('#fbAns, #axAns, .fb-sum, .ax-sum').count(), 0, 'примера для взрослых нет');
    await p.waitForFunction(() => performance.getEntriesByType('resource').some((e) => /\/api\/auth\/config/.test(e.name)));
    await p.waitForTimeout(300);
    assert.equal(await p.locator('[data-act=google], .ax-google').count(), 0, `${tag}: без GOOGLE_CLIENT_ID кнопки Google нет на входе`);
    await p.click('[data-act=toReg]'); await p.waitForSelector('[data-act=regRole]'); await p.click('[data-act=regRole][data-v=parent]'); await p.waitForSelector('[data-form=register]');   /* v2: шаг 1 — «Кім үшін?» */
    assert.equal(await p.locator('[data-act=google], .ax-google').count(), 0, `${tag}: …и на регистрации`);
    ok(`${tag}: ключи Google не заданы — «Google арқылы кіру» нет ни на входе, ни на регистрации`);
    google = true;
    await p.reload(); await p.waitForSelector('.mapview');
    await p.click(phone ? '#bnav [data-v=adults]' : '#adultBtn'); await p.waitForSelector('[data-act=google]');
    assert.ok(await p.locator('[data-act=google]').isVisible(), `${tag}: кнопка Google`);
    assert.match(await p.textContent('.ax-google'), /Google арқылы кіру.*Google-ден тек email мен атыңызды аламыз/s);
    const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 1, `${tag}: горизонтальная прокрутка ${o}`);
    ok(`${tag}: ключи Google заданы — вход по email и «Google арқылы кіру»`);
    await p.click('[data-act=exit]'); await p.waitForSelector('.mapview');
    if (phone) await p.evaluate(() => { const bx = document.getElementById('mapbox'); bx.scrollTop = bx.scrollHeight; });
    const links = await p.locator('a[href^="privacy.html"]:visible, a[href^="licenses.html"]:visible').count();
    assert.ok(links >= 2, `${tag}: ссылки подвала видны (${links})`);
    ok(`${tag}: ссылки «Құпиялылық» и «Лицензиялар» видны`);
    await ctx.close();
  }
  assert.deepEqual(errors, [], errors.join('\n'));
  await browser.close();
  console.log(`\nвсе проверки пройдены: ${n}`);
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
