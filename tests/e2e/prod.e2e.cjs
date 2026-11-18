/* Production-хосты: старая регистрация по почте закрыта. Гость без группы и семьи не делает ни одного запроса к /api/*, ?auth=1 ничего не открывает,
   нет «Ересектерге», карточки кабинета и ссылок на вход; в нижнем меню телефона Жол, Ойын, Ертегілер, Тұмарлар; в подвале есть ссылки на политику и лицензии.
   Запуск: sh deploy.sh && (cd deploy && python3 -m http.server 8765) &   PORT=8765 node tests/e2e/prod.e2e.cjs
   Хосты taiburyl.com и www.taiburyl.com направляются на 127.0.0.1 через host-resolver-rules. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const PORT = process.env.PORT || '8765';
/* taiburyl-app.pages.dev браузер принудительно открывает по https (домен .dev), поэтому его проверяем по списку PROD_HOSTS в auth.js */
const HOSTS = ['taiburyl.com', 'www.taiburyl.com'];
const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../auth.js'), 'utf8');
for (const h of ['taiburyl.com', 'www.taiburyl.com', 'taiburyl-app.pages.dev']) assert.ok(src.includes("'" + h + "'"), 'PROD_HOSTS без ' + h);
assert.ok(/REGISTRATION_OVERRIDE=false/.test(src) && /authParam=REGISTRATION_ENABLED&&!ON_PROD&&/.test(src), 'регистрация по почте не выключена флагом');
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

(async () => {
  const browser = await chromium.launch({ args: [`--host-resolver-rules=${HOSTS.map((h) => `MAP ${h} 127.0.0.1`).join(',')}`] });
  const errors = [];
  for (const host of HOSTS) for (const [name, w, h] of [['1440', 1440, 900], ['390', 390, 844]]) {
    const phone = w < 760;
    for (const q of ['', '?auth=1']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone });
      /* «старый вход» в хранилище: даже он не должен вызывать /api */
      await ctx.addInitScript(() => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-acct', '1'); localStorage.setItem('tb-active', JSON.stringify({ id: 'x', nickname: 'x', avatar: 'tulpar', src: 'parent' })); });
      const p = await ctx.newPage();
      const reqs = []; p.on('request', (r) => reqs.push(r.url()));
      p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
      await p.goto(`http://${host}:${PORT}/${q}`); await p.waitForSelector('.mapview'); await p.waitForTimeout(500);
      const tag = `${host}${q} ${name}px`;
      assert.deepEqual(reqs.filter((u) => /\/api\//.test(u)), [], `${tag}: запросы к /api`);
      const vis = await p.evaluate(() => {
        const re = /ересектерге|для взрослых|ата-ана кабинет|кабинет родител|регистр|тіркел(?!усіз)/i;
        return [...document.querySelectorAll('body *')].filter((e) => e.offsetParent !== null && !e.children.length && re.test(e.textContent || '')).map((e) => e.textContent.trim());
      });
      assert.deepEqual(vis, [], `${tag}: видны ${vis}`);
      assert.equal(await p.locator('#adultBtn:visible, #cardPar').count(), 0, `${tag}: кнопки взрослых`);
      if (phone) assert.deepEqual(await p.locator('#bnav button').allTextContents().then((a) => a.map((s) => s.trim())), ['Жол', 'Ойын', 'Ертегілер', 'Тұмарлар'], `${tag}: нижнее меню`);
      else assert.ok(await p.locator('.rcol #cardTum').isVisible(), `${tag}: карточка «Тұмарлар»`);
      /* принудительный вход в кабинет не открывается */
      await p.evaluate(() => { location.hash = 'adult'; }); await p.goto(`http://${host}:${PORT}/${q}#adult`); await p.waitForTimeout(400);
      assert.equal(await p.evaluate(() => document.documentElement.dataset.view), 'map', `${tag}: #adult открыл не карту`);
      assert.deepEqual(reqs.filter((u) => /\/api\//.test(u)), [], `${tag}: запросы к /api после #adult`);
      ok(`${tag}: регистрации нет, запросов к /api нет`);
      /* подвал со ссылками виден (карта; на телефоне — внизу карты, на компьютере — под картой) */
      if (phone) await p.evaluate(() => { const b = document.getElementById('mapbox'); b.scrollTop = b.scrollHeight; });
      const links = await p.locator('a[href^="privacy.html"]:visible, a[href^="licenses.html"]:visible').count();
      assert.ok(links >= 2, `${tag}: ссылки подвала видны (${links})`);
      ok(`${tag}: ссылки «Құпиялылық» и «Лицензиялар» видны`);
      /* «Мұғалімдерге», «Ата-аналарға», «Кодпен кіру» видны и на production */
      const sp = await p.locator('[data-sp]:visible').evaluateAll((a) => a.map((e) => e.dataset.sp));
      assert.deepEqual([...new Set(sp)].sort(), ['join', 'parent', 'teacher'], `${tag}: входы для учителей, родителей и по коду: ${sp}`);
      assert.deepEqual(reqs.filter((u) => /\/api\//.test(u)), [], `${tag}: запросы к /api из-за подвала`);
      ok(`${tag}: входы «Мұғалімдерге», «Ата-аналарға», «Кодпен кіру» видны, запросов к /api нет`);
      await ctx.close();
    }
  }
  assert.deepEqual(errors, [], errors.join('\n'));
  await browser.close();
  console.log(`\nвсе проверки пройдены: ${n}`);
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
