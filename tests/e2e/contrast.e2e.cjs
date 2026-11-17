/* Контраст текста в треке «играющих» (axe-core, правило color-contrast, WCAG AA) — тёмная и светлая тема, 360 и 1920 px.
   Экраны: главная, темы, задача, дебюты (список и дебют), тест и отчёт, игра (выбор бота), конец партии (окно), разбор
   (итоги и «Барлық жүрістер»), «Баптаулар», задание ребёнка, кабинет тренера. Плюс: в треке нет сказочных персонажей.
   Нужен бэкенд (BASE=http://127.0.0.1:8788, миграции 0001–0006); playwright и axe-core — из devDependencies (npm ci). */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
const AXE = path.join(process.cwd(), 'node_modules/axe-core/axe.min.js');
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const rnd = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;
const CHARS = /Алдар Көсе|Ер Төстік|Қобыланды|Құртқа|Қорқыт|Батыр жол/;

(async () => {
  const api = async (method, p, body, headers) => { const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': rnd(), ...(headers || {}) }, body: body ? JSON.stringify(body) : undefined }); return r.json(); };
  const sp = await api('POST', '/api/space', { type: 'group', name: 'Контраст', track: 'puzzles' });
  const K = { 'x-space-key': sp.key };
  await api('POST', '/api/space/children', { nickname: 'Тұлпар', avatar: 'at' }, K);
  const ids = (await (await fetch(BASE + '/puzzles/fork-1.json')).json()).puzzles.slice(0, 5).map((x) => x[0]);
  await api('POST', '/api/space/homework', { theme: 'fork', level: 1, puzzle_ids: ids, due_at: Math.floor(Date.now() / 1000) + 86400 }, K);
  const now = Math.floor(Date.now() / 1000);
  const ts = JSON.stringify([{ t: now - 86400 * 7, r: 1180, n: 6, m: 12, ms: 500, th: { fork: 1, pin: 0, skewer: 0 }, d: null }, { t: now, r: 1260, n: 8, m: 12, ms: 455, th: { fork: 1, pin: 0, mateIn1: 1 }, d: 80 }]);
  const pt = JSON.stringify({ 'fork-1': { a1: 3, a2: 1 }, 'pin-1': { b1: 1 } });

  const browser = await chromium.launch();
  const bad = [];
  const check = async (p, what) => {
    await p.waitForTimeout(350);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] } })).violations);
    for (const x of v) for (const nd of x.nodes) bad.push(`${what}: ${nd.target.join(' ')} — ${(nd.any[0] || {}).message || ''}`.slice(0, 260));
    const txt = await p.evaluate(() => document.querySelector('#app').innerText + ' ' + ((document.querySelector('#ov') || {}).innerText || '') + ' ' + ((document.querySelector('.toast') || {}).innerText || ''));
    assert.ok(!CHARS.test(txt), `${what}: в треке «играющих» сказочный персонаж: ${(txt.match(CHARS) || [])[0]}`);
  };
  const sqc = (sq) => { const c = sq.charCodeAt(0) - 97, r = 8 - +sq[1]; return `#scene .gc[data-c="${c}"][data-r="${r}"]`; };
  for (const [w, h] of [[1920, 1080], [360, 780]]) for (const th of ['dark', 'light']) {
    const ph = w < 760, tag = `${w} ${th}`, nav = (v) => (ph ? `#bnav [data-v=${v}]` : `#nav [data-v=${v}]`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: ph, hasTouch: ph, colorScheme: th, bypassCSP: true, extraHTTPHeaders: { 'cf-connecting-ip': rnd() } });
    await ctx.addInitScript(([pt, ts, th]) => { if (sessionStorage.getItem('s0')) return; sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-pzth', th); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); localStorage.setItem('tb-track', 'puzzles'); localStorage.setItem('tb-pt', pt); localStorage.setItem('tb-ts', ts); localStorage.setItem('tb-rvdepth', '10'); }, [pt, ts, th]);   /* v2: тема по умолчанию светлая — тёмную включаем явно */
    const p = await ctx.newPage();
    await p.goto(BASE + '/'); await p.waitForSelector('.pz-dash'); await check(p, `${tag} главная`);
    await p.click(ph ? '#sndBtnM' : '#sndBtnS'); await p.waitForSelector('#sndp [data-pzth]'); await check(p, `${tag} Баптаулар`); await p.keyboard.press('Escape'); await p.mouse.click(5, h - 200);
    await p.click(nav('puzzles')); await p.waitForSelector('.pt-home'); await check(p, `${tag} темы`);
    await p.click('.pt-lvb[data-set="fork-1"]'); await p.waitForFunction(() => { const d = window.TBTrainer.debug(); return d && d.phase === 'play'; }); await check(p, `${tag} задача`);
    await p.click('#ptHint'); await p.click('#ptHint'); await check(p, `${tag} задача с подсказкой`);
    await p.click(nav('openings')); await p.waitForSelector('.pz-op'); await check(p, `${tag} дебюты`);
    await p.click('.pz-op[data-op=italian]'); await p.waitForSelector('.op-tabs'); await check(p, `${tag} дебют`);
    await p.click(nav('trainer')); await p.click('[data-tile=test]'); await p.click('.ts-hist [data-rep="0"]'); await p.waitForSelector('.ts-rep'); await check(p, `${tag} отчёт теста`);
    if (w < 760) { await p.click(nav('trainer')); await p.click('.hm-tile[data-tile=play]'); } else await p.click(nav('play'));   /* v2: на телефоне «Ойын» — плитка на главной */ await p.waitForSelector('[data-pm=bot]'); await p.click('[data-pm=bot]'); await p.waitForSelector('.botcard');
    assert.deepEqual(await p.$$eval('.botcard b', (a) => a.map((e) => e.textContent)), ['Бот · 1-деңгей', 'Бот · 2-деңгей', 'Бот · 3-деңгей', 'Бот · 4-деңгей', 'Бот · 5-деңгей']);
    assert.equal(await p.locator('.botcard svg').count(), 0, 'боты без картинок персонажей');
    await check(p, `${tag} выбор бота`);
    await p.click('[data-pm=two]');
    for (const [f, t] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) { await p.click(sqc(f), { force: true }); await p.click(sqc(t), { force: true }); await p.waitForTimeout(200); }
    await p.waitForSelector('#plRevO'); assert.equal(await p.locator('#ov .feel, #ov svg').count(), 0, 'конец партии без «как ты себя чувствуешь» и картинки'); await check(p, `${tag} конец партии`);
    await p.click('#plRevO'); await p.click('[data-rs="b"]'); assert.equal(await p.locator('.botcard[data-c]').count(), 0, 'разбор без выбора героя');
    await p.click('#rvGo'); await p.waitForSelector('.rvsum', { timeout: 60000 }); await check(p, `${tag} разбор: итоги`);
    await p.click('#rvN'); assert.match(await p.textContent('.rvsum'), /— (Үздік|Тамаша|Жақсы|Дәлсіздік|Қателік|Өрескел қателік|Жіберіп алған жеңіс)/); await check(p, `${tag} разбор: ход`);
    await p.click('#rvAll'); await p.waitForSelector('#rvList .rvm'); await check(p, `${tag} разбор: все ходы`);
    await ctx.close();
    /* ребёнок группы: задание; тренер: кабинет */
    const c2 = await browser.newContext({ viewport: { width: w, height: h }, isMobile: ph, hasTouch: ph, colorScheme: th, bypassCSP: true, extraHTTPHeaders: { 'cf-connecting-ip': rnd() } });
    await c2.addInitScript(() => { if (sessionStorage.getItem('s0')) return; sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); localStorage.setItem('tb-track', 'puzzles'); });
    const d = await c2.newPage(); await d.goto(BASE + '/'); await d.waitForSelector('.pz-dash');
    await d.click(ph ? '#sndBtnM' : '#sndBtnS'); await d.click('#sndp [data-space=join]'); await d.fill('input[name=code]', sp.space.join_code); await d.press('input[name=code]', 'Enter');
    await d.waitForSelector('.ax-tile'); await d.click('.ax-tile:has(b:text-is("Тұлпар"))'); await d.waitForSelector('.pt-hw'); await check(d, `${tag} задание ребёнка`);
    await c2.close();
    const c3 = await browser.newContext({ viewport: { width: w, height: h }, isMobile: ph, hasTouch: ph, colorScheme: th, bypassCSP: true, extraHTTPHeaders: { 'cf-connecting-ip': rnd() } });
    await c3.addInitScript(() => { if (sessionStorage.getItem('s0')) return; sessionStorage.setItem('s0', '1'); localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); localStorage.setItem('tb-track', 'puzzles'); });
    const t = await c3.newPage(); await t.goto(BASE + '/'); await t.waitForSelector('.pz-dash');
    await t.click(ph ? '#sndBtnM' : '#sndBtnS'); await t.click('#sndp [data-space=teacher]'); await t.click('[data-act=toKey]'); await t.fill('#spKeyIn', sp.key); await t.press('#spKeyIn', 'Enter');
    await t.waitForSelector('.sp-kid'); await check(t, `${tag} кабинет тренера`);
    await c3.close();
    ok(`${tag}: контраст текста по WCAG AA на всех экранах трека, без сказочных персонажей`);
  }
  await api('DELETE', '/api/space', null, K);
  await browser.close();
  /* одинаковые нарушения на разных экранах печатаем один раз */
  const uniq = [...new Map(bad.map((x) => [x.replace(/^\d+ \w+ [^:]+: /, '').replace(/\[(data-[a-z]+|href)[^\]]*\]/g, ''), x])).values()];
  if (uniq.length) console.log(uniq.join('\n'));
  assert.equal(uniq.length, 0, `нарушений контраста: ${uniq.length} (всего ${bad.length})`);
  ok('нарушений контраста нет');
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e.message.slice(0, 6000)); process.exit(1); });
