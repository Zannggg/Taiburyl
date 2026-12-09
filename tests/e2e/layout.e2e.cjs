/* Проверка вёрстки: каждый раздел и вход в урок сразу (без изменения размера окна) показывают непустое содержимое видимой высоты.
   Гость не делает запрос /api/auth/me. Запуск: sh deploy.sh && npx wrangler pages dev deploy --port 8788 --ip 127.0.0.1  (или любой статический сервер)
            BASE=http://127.0.0.1:8788 node tests/e2e/layout.e2e.cjs */
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

/* содержимое #app: высота не меньше 300 px, внутри есть видимые элементы, и они попадают в окно */
async function visible(p, label) {
  await p.waitForTimeout(250);
  const r = await p.evaluate(() => {
    const a = document.getElementById('app'), b = a.getBoundingClientRect();
    const kids = [...a.querySelectorAll('h1,h2,svg,button')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 20 && q.height > 10 && q.bottom > 0 && q.top < innerHeight; });
    return { h: Math.round(b.height), w: Math.round(b.width), kids: kids.length, ovX: document.documentElement.scrollWidth > innerWidth };
  });
  assert.ok(r.h >= 300, `${label}: высота #app ${r.h}`);
  assert.ok(r.kids >= 2, `${label}: видимых элементов ${r.kids}`);
  assert.ok(!r.ovX, `${label}: горизонтальная прокрутка`);
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const [name, w, h] of [['1440', 1440, 900], ['360', 360, 740]]) {
    const phone = w < 760;
    for (const done of [[], ['board', 'story']]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone });
      await ctx.addInitScript((d) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('tb-intro', '1'); if (d.length) localStorage.setItem('tb-prog', JSON.stringify({ done: d })); } }, done);
      const p = await ctx.newPage();
      const reqs = []; p.on('request', (r) => reqs.push(r.url()));
      p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
      await p.goto(BASE + '/'); await p.waitForSelector('.mapview');
      assert.equal(reqs.filter((u) => u.includes('/api/auth/me')).length, 0, 'гость дёргает /api/auth/me');
      const tag = `${name}px, пройдено ${done.length}`;
      const nav = (k) => p.click(`${phone ? '#bnav' : '#nav'} [data-v=${k}]`);
      const toMap = async () => { await nav('path'); await p.waitForSelector('.mapview'); };

      /* вход в урок: «Бастау», текущий аул, пройденный аул */
      const lesson = async (how, act) => {
        await toMap(); await act();
        await p.waitForSelector('#app .spread, #app .sheet, #app .mapwrap', { timeout: 5000 });
        assert.notEqual(await p.evaluate(() => document.documentElement.dataset.view), 'map', `${how}: урок не открылся`);
        await visible(p, `урок (${how}), ${tag}`); ok(`урок открывается сразу: ${how}, ${tag}`);
      };
      await lesson('Бастау', async () => p.click((await p.locator('#startFix').count()) ? (phone ? '#startFix' : '#goPlate') : '#goPlate'));
      await lesson('клик по текущему аулу', async () => p.click((await p.locator('.aul.cur .yurt').count()) ? '.aul.cur .yurt' : '.aul.cur'));
      if (done.length) await lesson('клик по пройденному аулу', async () => { await p.evaluate(() => { const b = document.getElementById('mapbox'); b.scrollTop = b.scrollHeight; }); await p.waitForTimeout(200); await p.locator((await p.locator('.aul.done .yurt').count()) ? '.aul.done:visible .yurt' : '.aul.done').last().click(); });

      /* разделы меню */
      const sections = phone ? ['play', 'tales'] : ['play', 'tasks', 'tales', 'tumars', 'aldar'];
      for (const k of sections) { await nav(k); await visible(p, `${k}, ${tag}`); ok(`раздел ${k} сразу с содержимым, ${tag}`); }
      if (phone) { /* тұмары — из шапки; есептер и Алдар Көсе — внутри «Ойын» */
        await nav('path'); await p.click('#tumAll'); await visible(p, `tumars, ${tag}`); ok(`раздел tumars (кнопка «тұмар» на карте; в шапке — переключатель режима), ${tag}`);
        for (const g of ['tasks', 'aldar']) { await nav('play'); await p.click(`#altLinks [data-go=${g}]`); await visible(p, `${g}, ${tag}`); ok(`раздел ${g} (из «Ойын»), ${tag}`); }
      }
      await toMap(); await visible(p, `карта, ${tag}`); ok(`карта, ${tag}`);
      await ctx.close();
    }
  }
  /* телефон: плавающая кнопка «Бастау» не перекрывает входы подвала («Мұғалімдерге», «Ата-аналарға», «Кодпен кіру», «Құпиялылық», «Лицензиялар»),
     подвал не уходит под нижнее меню, ссылки ≥ 44 px и целиком в окне. Эмуляция: iPhone 17 Pro (393×852 и Safari с панелями ≈ 393×660, зона безопасности внизу 34 px),
     Chrome Android (Pixel 7 и узкие 360 px), ширины 360–430. Размеры карты — в двух состояниях прогресса. */
  {
    const iosSafe = ':root{--mt:calc(56px + 59px)!important;--bn:calc(62px + 34px)!important}';
    const phones = [['iPhone 17 Pro, Safari с панелями', 393, 660, true], ['iPhone 17 Pro, полный экран', 393, 852, true], ['iPhone SE', 375, 667, true], ['iPhone 17 Pro Max', 430, 740, true],
      ['Android 360×640', 360, 640, false], ['Android 360×740', 360, 740, false], ['Pixel 7', 412, 780, false], ['Android 390', 390, 700, false]];
    for (const [name, w, h, ios] of phones) {
      for (const done of [[], ['board', 'story', 'rook']]) {
        const base = ios ? devices['iPhone 15 Pro'] : devices['Pixel 7'];
        const ctx = await browser.newContext({ userAgent: base.userAgent, deviceScaleFactor: base.deviceScaleFactor, isMobile: true, hasTouch: true, viewport: { width: w, height: h } });
        await ctx.addInitScript((d) => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); if (d.length) localStorage.setItem('tb-prog', JSON.stringify({ done: d })); }, done);
        const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
        await p.goto(BASE + '/'); await p.waitForSelector('.mapview'); await p.waitForTimeout(500);
        if (ios) await p.addStyleTag({ content: iosSafe }); await p.waitForTimeout(250);
        const r = await p.evaluate(() => {
          const R = (e) => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width, h: q.height }; };
          const btn = R(document.getElementById('startFix') || document.getElementById('goPlate')), nav = R(document.getElementById('bnav'));
          const links = [...document.querySelectorAll('.m3-foot a')].map((a) => ({ txt: a.textContent.trim(), ...R(a) }));
          const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
          return { n: links.length, overlap: links.filter((l) => hit(l, btn)).map((l) => l.txt), underNav: links.filter((l) => l.b > nav.t + 1).map((l) => l.txt),
            small: links.filter((l) => l.h < 43.5).map((l) => l.txt + ' ' + Math.round(l.h)), outside: links.filter((l) => l.l < 0 || l.r > innerWidth).map((l) => l.txt), btnNav: hit(btn, nav), btnInView: btn.t >= 0 && btn.b <= innerHeight,
            ovX: document.documentElement.scrollWidth > innerWidth };
        });
        const tag = `${name} ${w}×${h}, пройдено ${done.length}`;
        assert.equal(r.n, 5, `${tag}: ссылок в подвале ${r.n}`);
        assert.deepEqual(r.overlap, [], `${tag}: «Бастау» перекрывает ${r.overlap}`);
        assert.deepEqual(r.underNav, [], `${tag}: подвал под нижним меню ${r.underNav}`);
        assert.deepEqual(r.small, [], `${tag}: ссылки меньше 44 px ${r.small}`);
        assert.deepEqual(r.outside, [], `${tag}: ссылки за краем окна ${r.outside}`);
        assert.ok(!r.btnNav && r.btnInView && !r.ovX, `${tag}: кнопка ${JSON.stringify(r)}`);
        ok(`${tag}: «Бастау» не перекрывает входы подвала, всё в окне`);
        await ctx.close();
      }
    }
  }
  assert.deepEqual(errors, [], errors.join('\n'));
  ok('нет ошибок в консоли');
  await browser.close();
  console.log(`\nвсе проверки пройдены: ${n}`);
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
