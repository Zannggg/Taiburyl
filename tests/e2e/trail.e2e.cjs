/* v2: эти проверки — для прежней карты в перспективе, она включается флагом tb-map3d = 1 (по умолчанию — карта-степь v2, kidsmap.e2e.cjs).
 Тропа, юрты и цель пути: тропа не проходит сквозь юрты, юрты без синего, стрик только в шапке (телефон) и в красной плашке (компьютер),
   ставка батыра видна у горизонта с самого начала, при пройденных аулах яркая, с подписью «Жақында / Скоро».
   Запуск: sh deploy.sh && (cd deploy && python3 -m http.server 8765) &   PORT=8765 node tests/e2e/trail.e2e.cjs  (хост taiburyl.com → 127.0.0.1) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const PORT = process.env.PORT || '8765';
const BASE = process.env.BASE || `http://taiburyl.com:${PORT}`;
const IDS = ['board', 'story', 'rook', 'bishop', 'queen', 'king', 'knight', 'pawn', 'safe', 'check', 'rules', 'mates'];
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

(async () => {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP taiburyl.com 127.0.0.1'] });
  const errors = [];
  for (const [name, w, h] of [['390', 390, 844], ['1440', 1440, 900]]) {
    const phone = w < 760;
    for (const done of [0, 6, 12]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
      await ctx.addInitScript(([d, day]) => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-map3d', '1'); localStorage.setItem('tb-tut', '1'); if (d.length) localStorage.setItem('tb-prog', JSON.stringify({ done: d })); localStorage.setItem('tb-streak', JSON.stringify({ last: day, n: 4 })); }, [IDS.slice(0, done), today()]);
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
      await p.goto(BASE + '/'); await p.waitForSelector('.mapview'); await p.waitForTimeout(700);
      /* 1. тропа не проходит сквозь юрты (во всех положениях камеры) */
      const bad = await p.evaluate(async () => {
        const bx = document.getElementById('mapbox'), out = [];
        for (let t = bx.scrollHeight; t >= 0; t -= 90) {
          bx.scrollTop = t; await new Promise((r) => setTimeout(r, 40));
          const d = window.TBR.mapDebug(); if (!d || !d.road) { out.push('нет отладочных данных'); continue; }
          d.pos.forEach((p, j) => { if (!p) return;
            const x0 = p.x - 60 * p.k, x1 = p.x + 60 * p.k, y0 = p.y + 31 - 110 * p.k, y1 = p.y + 31;
            d.road.forEach((q) => { if (q.y > y0 && q.y < y1 && q.x + q.r * .9 > x0 && q.x - q.r * .9 < x1) out.push(`аул ${j}: тропа под юртой (scroll ${t})`); }); });
        }
        return [...new Set(out)];
      });
      assert.deepEqual(bad, []); ok(`${name}px, пройдено ${done}: тропа нигде не проходит сквозь юрты`);
      await p.evaluate(() => { document.getElementById('mapbox').scrollTop = 1e6; }); await p.waitForTimeout(300);
      /* 2. нет синего на юртах: ни в аулах, ни в декоре, ни в ленте */
      const blue = await p.evaluate(() => {
        const isBlue = (c) => { const m = c && c.match(/rgb\((\d+), (\d+), (\d+)\)/); if (!m) return false; const [r, g, b] = [+m[1], +m[2], +m[3]]; return b > r + 40 && b > g + 20; };
        const bad = [];
        document.querySelectorAll('.aul svg *, .m3-d svg *, .aul .rib').forEach((e) => { const cs = getComputedStyle(e); if (isBlue(cs.fill) || isBlue(cs.stroke) || isBlue(cs.backgroundColor)) bad.push(e.tagName); });
        return bad;
      });
      assert.deepEqual(blue, []); ok(`${name}px, пройдено ${done}: на юртах и ленте нет синего`);
      /* 3. стрик — только в шапке (телефон) / красной плашке (компьютер) */
      const fl = await p.evaluate(() => [...document.querySelectorAll('svg')].filter((s) => s.innerHTML.includes('#E8742A') && s.getBoundingClientRect().width > 0).map((s) => (s.closest('#plate,#mtop') || {}).id || ((s.parentElement && (s.parentElement.id || s.parentElement.className)) || '?')));
      /* телефон: в шапке — переключатель «Балалар | Ересектер»; серия на основной карте-степи — фишка «N күн» (kidsmap), эта карта — под флагом */
      assert.deepEqual(fl, phone ? [] : ['plate']);
      if (phone) assert.equal(await p.locator('#mtop #streakM:visible').count(), 0, 'в шапке телефона стрика нет');
      ok(`${name}px, пройдено ${done}: ${phone ? 'в шапке телефона стрика нет (место переключателя режима)' : 'значок стрика один — в красной плашке'}`);
      /* 4. ставка батыра: видна с самого начала; яркая и с подписью только когда пройдены все аулы */
      const od = await p.evaluate(() => { const e = document.getElementById('m3orda'), r = e.getBoundingClientRect(), st = document.getElementById('mscene').getBoundingClientRect(), cs = getComputedStyle(e), so = document.getElementById('m3soon');
        return { w: r.width, in: r.left >= st.left && r.right <= st.right && r.top >= st.top, lit: e.classList.contains('lit'), op: +cs.opacity, soon: so ? so.textContent.trim() : '', soonIn: so ? (so.getBoundingClientRect().left >= st.left && so.getBoundingClientRect().right <= st.right) : true, pass: !!document.querySelector('.m3-pass') }; });
      assert.ok(od.w > 100 && od.in && od.op > .5, 'ставка видна'); ok(`${name}px, пройдено ${done}: ставка батыра на горизонте видна (${Math.round(od.w)} px)`);
      if (done === 12) { assert.ok(od.lit && od.pass && /^(Жақында|Скоро)$/.test(od.soon) && od.soonIn); ok(`${name}px: все аулы пройдены — ставка яркая, виден перевал, подпись «${od.soon}»`); }
      else { assert.ok(!od.lit && !od.pass && od.soon === ''); ok(`${name}px, пройдено ${done}: ставка — дальний силуэт, без перевала и подписи`); }
      await ctx.close();
    }
  }
  assert.deepEqual(errors, []);
  await browser.close(); console.log('все проверки пройдены');
})().catch((e) => { console.error('ПРОВАЛ:', e.message); process.exit(1); });
