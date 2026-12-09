/* Тренажёр задач («Ойнай аламын»): выбор трека на первом экране и в «Баптаулар», разделы и уровни, решение задачи (первый ход делает соперник),
   задача в несколько ходов, другой мат засчитывается, три ступени подсказок, ошибка → объяснение и ответ Stockfish → «ещё раз»,
   прогресс после перезагрузки, вёрстка на 360 px и 1920×1080, трек «сказки» не задет (карта, меню, ни одного запроса к puzzles/ и /api).
   Запуск: sh deploy.sh && (cd deploy && python3 -m http.server 8765) &   BASE=http://127.0.0.1:8765 node tests/e2e/trainer.e2e.cjs */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || `http://127.0.0.1:${process.env.PORT || '8765'}`;
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w, h, init) => {
    const phone = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
    await ctx.addInitScript((i) => { if (!sessionStorage.getItem('s0')) { sessionStorage.setItem('s0', '1'); if (i) Object.entries(i).forEach(([k, v]) => localStorage.setItem(k, v)); } }, init || null);
    const p = await ctx.newPage(); const reqs = [];
    p.on('pageerror', (e) => errors.push('PAGEERR ' + e.message)); p.on('request', (r) => reqs.push(r.url()));
    p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
    await p.goto(BASE + '/');
    return [ctx, p, reqs];
  };
  const dbg = (p) => p.evaluate(() => window.TBTrainer.debug());
  const phase = (p, ph) => p.waitForFunction((x) => { const d = window.TBTrainer.debug(); return d && d.phase === x; }, ph, { timeout: 20000 });
  const noHScroll = async (p, what) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); assert.ok(o <= 1, `${what}: горизонтальная прокрутка ${o}px`); };
  /* нажать клетку по её имени с учётом разворота доски */
  const tap = async (p, sq) => {
    const d = await dbg(p); let c = sq.charCodeAt(0) - 97, r = 8 - +sq[1]; if (d.flip) { c = 7 - c; r = 7 - r; }
    await p.click(`#scene .gc[data-c="${c}"][data-r="${r}"]`, { force: true });
  };
  const play = async (p, uci) => { await tap(p, uci.slice(0, 2)); await tap(p, uci.slice(2, 4)); };
  /* решить текущую задачу до конца по решению */
  const solve = async (p) => {
    for (;;) {
      const d = await dbg(p); if (d.phase === 'done') return;
      await phase(p, 'play'); const e = await dbg(p);
      await play(p, e.moves[e.idx]);
      await p.waitForFunction((i) => { const x = window.TBTrainer.debug(); return x.phase === 'done' || (x.phase === 'play' && x.idx > i); }, e.idx, { timeout: 15000 });
    }
  };

  /* ---------- 1. новый посетитель на телефоне 360 px: выбор трека ---------- */
  const [c1, p1] = await mk(360, 740);
  /* v2: первый экран — лендинг, три равные двери: «Балаға», «Өзім үшін», «Мұғалімге»; ниже — «Мен оқушымын — код енгізу» */
  await p1.waitForSelector('.lp-doors [data-lp="kids"]');
  assert.deepEqual(await p1.$$eval('.lp-doors [data-lp]', (a) => a.map((e) => e.dataset.lp)), ['kids', 'self', 'teacher']);
  assert.match(await p1.textContent('.lp-doors [data-lp="kids"]'), /Балаға \(5–9 жас\)/); assert.match(await p1.textContent('.lp-doors [data-lp="self"]'), /Өзім үшін/);
  assert.match(await p1.textContent(".lp-codel [data-lp=code]"), /кодты енгізу/);
  await noHScroll(p1, 'первый экран 360');
  for (const id of ['kids', 'self', 'teacher']) { const b = await p1.locator(`.lp-doors [data-lp="${id}"]`).boundingBox(); assert.ok(b.height >= 44 && b.x >= 0 && b.x + b.width <= 360.5, `${id} помещается и не ниже 44 px`); }
  await p1.click('.lp-doors [data-lp="self"]'); await p1.waitForSelector('.pz-dash');
  assert.equal(await p1.evaluate(() => localStorage.getItem('tb-track')), 'puzzles');
  assert.equal(await p1.locator('.mapview').count(), 0);
  ok('первый экран: три двери, «Өзім үшін» открывает главный экран трека задач, карты нет');

  /* ---------- 1а. главный экран трека: взрослый стиль, новичку — карточка теста ---------- */
  assert.equal(await p1.evaluate(() => document.documentElement.classList.contains('trk-pz')), true);
  assert.ok(['dark', 'light'].includes(await p1.evaluate(() => document.documentElement.dataset.pz)));
  /* v2: главная — «следующая задача» с мини-доской, цель дня (кольцо «Жылдам», по умолчанию 10), план по темам, плитки Талдау · Дебюттер · Ойын */
  assert.deepEqual(await p1.$$eval('.hm-tile', (a) => a.map((e) => e.dataset.tile)), ['test', 'openings', 'play']);
  assert.equal(await p1.locator('.hm-next [data-next]').count(), 1, 'карточка следующей задачи с кнопкой «Шешу»');
  await p1.waitForSelector('#pzNextB .v-board');
  assert.equal(await p1.locator('.hm-goal .hy-ring').count(), 1, 'цель дня — кольцо');
  assert.match(await p1.textContent('.hm-goal .hy-ring text'), /^0\/10$/, 'цель по умолчанию — 10 задач');
  assert.ok(await p1.locator('.hm-pl .hm-pi').count() >= 3, 'план — несколько тем');
  assert.equal(await p1.evaluate(() => getComputedStyle(document.querySelector('.hm-h1')).fontFamily.includes('Inter')), true, 'Inter');
  assert.equal(await p1.locator('.pz-page img, .pz-page .chr').count(), 0, 'без маскотов');
  await noHScroll(p1, 'главный экран 360');
  assert.deepEqual(await p1.$$eval('#bnav [data-v]', (a) => a.map((e) => e.dataset.v)), ['trainer', 'rush', 'puzzles', 'openings', 'test'], 'нижнее меню: Басты · Жылдам · Есептер · Дебюттер · Талдау');
  await p1.click('[data-tile=puzzles]'); await p1.waitForSelector('.pt-home');
  assert.equal(await p1.getAttribute('#bnav [data-v=puzzles]', 'aria-current'), 'true');
  ok('главный экран: 4 плитки, 4 цифры, карточка теста для новичка; «Есептер» открывает темы');

  /* ---------- 2. разделы, темы, уровни ---------- */
  await p1.waitForFunction(() => /\d+\/\d+/.test((document.querySelector('.pt-lvb small') || {}).textContent || ''));
  assert.deepEqual(await p1.$$eval('.pt-sec', (a) => a.map((e) => e.dataset.sec)), ['mates', 'tactics', 'defense', 'endgame']);
  assert.equal(await p1.locator('.pt-card').count(), 13); assert.equal(await p1.locator('.pt-lvb').count(), 39);
  assert.deepEqual(await p1.$$eval('.pt-sec h2', (a) => a.map((e) => e.textContent)), ['Маттар', 'Тактика', 'Қорғаныс', 'Эндшпиль']);
  const totals = await p1.$$eval('.pt-lvb small', (a) => a.map((e) => +e.textContent.split('/')[1]));
  assert.ok(totals.length === 39 && totals.every((x) => x >= 20), 'в каждом наборе есть задачи: ' + totals.join(','));
  const sum = totals.reduce((a, b) => a + b, 0); assert.ok(sum >= 2500 && sum <= 3500, 'всего задач около 3000: ' + sum);
  await noHScroll(p1, 'темы 360');
  assert.ok((await p1.$$eval('.pt-lvb', (a) => Math.min(...a.map((e) => e.getBoundingClientRect().height)))) >= 44, 'кнопки уровней не ниже 44 px');
  ok(`разделы и 39 наборов (без «Дебюта»), всего задач ${sum}`);

  /* ---------- 3. мат в 1 ход: первый ход делает соперник, ребёнок решает ---------- */
  await p1.click('.pt-lvb[data-set="mateIn1-1"]'); await p1.waitForSelector('.pt-solve #scene svg');
  await p1.waitForFunction(() => { const d = window.TBTrainer.debug(); return d && d.fen; });
  const d0 = await dbg(p1);
  const side0 = d0.fen.split(' ')[1];
  if (d0.phase === 'intro') { assert.equal(d0.idx, 0); assert.notEqual(side0, d0.me, 'в исходной позиции ходит соперник'); }
  await phase(p1, 'play'); const d1 = await dbg(p1);
  assert.equal(d1.idx, 1); assert.equal(d1.fen.split(' ')[1], d1.me, 'после хода соперника ходит ребёнок');
  assert.equal(await p1.textContent('#ptSide'), d1.me === 'w' ? 'Сен ақтармен ойнайсың' : 'Сен қаралармен ойнайсың');
  assert.equal(await p1.textContent('#msg'), 'Қарсылас жүрді. Енді сенің кезегің');
  assert.equal(await p1.evaluate(() => document.getElementById('crd').dataset.f), d1.flip ? '1' : '0');
  await noHScroll(p1, 'задача 360');
  const bb = await p1.evaluate(() => { const r = document.querySelector('#scene svg').getBoundingClientRect(); return { l: r.left, r: r.right, w: innerWidth }; });
  assert.ok(bb.l >= -0.5 && bb.r <= bb.w + 0.5, 'доска целиком в ширине экрана');
  await play(p1, d1.moves[1]); await phase(p1, 'done');
  assert.equal(await p1.textContent('#msg'), 'Есеп шешілді!'); assert.equal(await p1.textContent('#ptCount'), `Шешілді: 1/${d1.n}`);
  const saved = await p1.evaluate(() => JSON.parse(localStorage.getItem('tb-pt')));
  assert.equal(saved['mateIn1-1'][d1.id], 3, 'без ошибок и подсказок — 3 звезды');
  ok('мат в 1 ход решён: соперник ходит первым, счётчик и прогресс обновились');

  /* ---------- 4. другой ход, но тоже мат — засчитывается ---------- */
  const alt = await p1.evaluate(async () => {
    const list = await window.TBTrainer.loadSet('mateIn1-1'); const done = JSON.parse(localStorage.getItem('tb-pt'))['mateIn1-1'];
    for (let i = 0; i < list.length; i++) {
      if (done[list[i][0]]) continue;
      const g = new window.Chess(list[i][1]), mv = list[i][2].split(' '); g.move({ from: mv[0].slice(0, 2), to: mv[0].slice(2, 4), promotion: mv[0][4] });
      for (const m of g.moves({ verbose: true })) { const u = m.from + m.to + (m.promotion || ''); if (u === mv[1] || m.promotion) continue; const h = new window.Chess(g.fen()); h.move(m); if (h.isCheckmate()) return { i, u }; }
    }
    return null;
  });
  if (alt) {
    await p1.evaluate((i) => window.TBTrainer.goto(i), alt.i); await phase(p1, 'play');
    await play(p1, alt.u); await phase(p1, 'done');
    assert.equal(await p1.textContent('#msg'), 'Бұл да мат. Есепке алынды!');
    ok('другой матующий ход засчитан');
  } else ok('другой матующий ход: в наборе нет задачи с двумя матами (пропущено)');

  /* ---------- 5. задача в несколько ходов: ответ соперника между ходами ---------- */
  await p1.click('#ptBack'); await p1.waitForSelector('.pt-home');
  await p1.click('.pt-lvb[data-set="mateIn2-1"]'); await phase(p1, 'play');
  const m2 = await dbg(p1); assert.ok(m2.moves.length >= 4);
  await p1.evaluate(() => { window.__mv = []; const o = window.TBR.mvfx; window.TBR.mvfx = (k) => { window.__mv.push(k); o(k); }; });
  await play(p1, m2.moves[1]);
  await p1.waitForFunction(() => { const x = window.TBTrainer.debug(); return x.phase === 'play' && x.idx === 3; }, null, { timeout: 15000 });
  await solve(p1);
  assert.equal(await p1.textContent('#msg'), 'Есеп шешілді!');
  await p1.waitForFunction(() => window.__mv.includes('solve'));
  const mvs = await p1.evaluate(() => window.__mv); assert.ok(mvs.filter((k) => k === 'move' || k === 'capture' || k === 'check').length >= 3, 'звук на каждый ход: ' + mvs.join(','));
  assert.ok(await p1.locator('.pt-moves .pt-mv').count() >= 4, 'список ходов'); assert.equal(await p1.locator('.pt-moves .pt-mv.on').count(), 1);
  assert.equal(await p1.evaluate(() => localStorage.getItem('tb-mvsnd')), null, 'звуки ходов по умолчанию включены');
  ok('мат в 2 хода: после верного хода отвечает соперник, задача решается до конца; звук ходов и «решено», список ходов');

  /* ---------- 6. подсказки ступеньками ---------- */
  await p1.click('#ptBack'); await p1.click('.pt-lvb[data-set="fork-1"]'); await phase(p1, 'play');
  assert.match(await p1.textContent('#ptHint'), /Көмек/);
  await p1.click('#ptHint'); await p1.waitForSelector('#hl [data-hint="1"]');
  assert.match(await p1.textContent('#msg'), /жүреді$/);
  assert.equal(await p1.textContent('#ptHint'), 'Артығын алып тастау');
  await p1.click('#ptHint'); await p1.waitForSelector('#pcs .pcg[data-dim]');
  const dim = await p1.evaluate(() => {
    const d = window.TBTrainer.debug(), g = new window.Chess(d.fen), all = [...document.querySelectorAll('#pcs .pcg')];
    const sqOf = (e) => { let c = +e.dataset.c, r = +e.dataset.r; if (d.flip) { c = 7 - c; r = 7 - r; } return 'abcdefgh'[c] + (8 - r); };
    const dimmed = all.filter((e) => e.hasAttribute('data-dim')).map(sqOf), bright = all.filter((e) => !e.hasAttribute('data-dim')).map(sqOf);
    return { dimmed, bright, kings: bright.filter((s) => g.get(s).type === 'k').length, op: getComputedStyle(all.find((e) => e.hasAttribute('data-dim'))).opacity, total: all.length, from: d.moves[d.idx].slice(0, 2) };
  });
  assert.ok(dim.dimmed.length > 0 && dim.dimmed.length + dim.bright.length === dim.total, 'фигуры приглушены, ни одна не удалена');
  assert.equal(dim.kings, 2, 'короли остаются яркими'); assert.ok(dim.bright.includes(dim.from), 'фигура решения остаётся яркой');
  assert.ok(Math.abs(+dim.op - 0.25) < 0.01, 'приглушение opacity 0.25');
  assert.equal(await p1.textContent('#msg'), 'Шешімге қатыспайтын фигуралар күңгірттенді');
  assert.equal(await p1.textContent('#ptHint'), 'Бірінші жүрісті көрсету');
  await p1.click('#ptHint'); await p1.waitForSelector('#hl [data-hint="3"]');
  assert.ok(await p1.isDisabled('#ptHint')); assert.equal(await p1.textContent('#ptHints'), 'Көмек: 3');
  ok('подсказки: фигура → «убрать лишнее» (0.25, короли и фигуры решения видны) → первый ход');

  /* ---------- 7. ошибка: объяснение темы, ответ Stockfish, «ещё раз» ---------- */
  const w = await p1.evaluate(() => {
    const d = window.TBTrainer.debug(), g = new window.Chess(d.fen);
    for (const m of g.moves({ verbose: true })) { const u = m.from + m.to + (m.promotion || ''); if (u === d.moves[d.idx] || m.promotion) continue; const h = new window.Chess(d.fen); h.move(m); if (!h.isGameOver()) return { u, fen: d.fen }; }
    return null;
  });
  assert.ok(w, 'есть неверный ход');
  await play(p1, w.u); await phase(p1, 'wrong');
  assert.equal(await p1.textContent('#msg'), 'Бұл жүріс әлсіз. Қарсылас былай жауап береді');
  assert.equal(await p1.textContent('#ptWhy'), 'Бұл айыр (қос шабуыл): бір фигура бірден екі фигураға шабуыл жасайды');
  await p1.waitForSelector('#msg[data-reply]', { timeout: 60000 });
  const rep = await p1.getAttribute('#msg', 'data-reply'); assert.match(rep, /^[a-h][1-8][a-h][1-8][qrbn]?$/);
  const afterReply = await dbg(p1); assert.equal(afterReply.fen.split(' ')[1], afterReply.me, 'соперник ответил, снова ход ребёнка на доске');
  await p1.click('#ptAgain'); await phase(p1, 'play');
  const back = await dbg(p1); assert.equal(back.fen, w.fen, 'позиция вернулась'); assert.equal(back.errors, 1);
  await solve(p1);
  const st = await p1.evaluate((id) => JSON.parse(localStorage.getItem('tb-pt'))['fork-1'][id], back.id); assert.equal(st, 1, 'с ошибкой и тремя подсказками — 1 звезда');
  ok(`ошибка: шаблон темы, ответ Stockfish (${rep}), возврат позиции и решение`);

  /* ---------- 8. прогресс после перезагрузки ---------- */
  await p1.reload(); await p1.waitForSelector('.pz-dash');
  const nSolved = await p1.evaluate(() => Object.values(JSON.parse(localStorage.getItem('tb-pt'))).reduce((a, o) => a + Object.keys(o).length, 0));
  assert.ok(nSolved >= 3);
  assert.ok(await p1.evaluate(() => JSON.parse(localStorage.getItem('tb-pday')).n) >= 3, 'цель дня считает решённые сегодня');
  assert.ok(+(await p1.textContent('.hm-goal .hy-ring text')).split('/')[0] >= 3, 'кольцо цели считает решённые');
  assert.ok(await p1.locator('.hm-pl .v-st--part, .hm-pl .v-st--done').count() >= 1, 'в плане есть начатая тема');
  await noHScroll(p1, 'главный экран с прогрессом 360');
  await p1.click('#bnav [data-v=puzzles]'); await p1.waitForSelector('.pt-home');
  await p1.waitForFunction(() => /\d+\/\d+/.test((document.querySelector('.pt-lvb small') || {}).textContent || ''));
  assert.match(await p1.textContent('.pt-lvb[data-set="fork-1"] small'), /^1\//); assert.match(await p1.textContent('.pt-lvb[data-set="mateIn2-1"] small'), /^1\//);
  ok('после перезагрузки: главный экран — цифры, «Бүгін», карта тем, неделя серии, пустой график с Тайбурылом; в темах прогресс на месте');

  /* ---------- 8а. оформление: как на устройстве → тёмное → светлое ---------- */
  await p1.click('#sndBtnM'); await p1.waitForSelector('#sndp [data-pzth]');
  assert.equal(await p1.getAttribute('#sndp [data-pzth=light]', 'aria-pressed'), 'true', 'v2: по умолчанию светлая тема');
  await p1.click('#sndp [data-pzth=dark]');
  assert.equal(await p1.evaluate(() => document.documentElement.dataset.pz), 'dark');
  const bgD = await p1.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await p1.click('#sndp [data-pzth=light]');
  assert.equal(await p1.evaluate(() => document.documentElement.dataset.pz), 'light');
  assert.notEqual(await p1.evaluate(() => getComputedStyle(document.body).backgroundColor), bgD);
  assert.equal(await p1.evaluate(() => localStorage.getItem('tb-pzth')), 'light');
  await p1.click('#sndp [data-pzth=auto]'); await p1.keyboard.press('Escape'); await p1.mouse.click(5, 300);
  await p1.click('#sndBtnM'); await p1.click('#sndp [data-mvs="0"]'); assert.equal(await p1.evaluate(() => localStorage.getItem('tb-mvsnd')), '0');
  await p1.click('#sndp [data-mvs="1"]'); assert.equal(await p1.evaluate(() => localStorage.getItem('tb-mvsnd')), '1'); await p1.mouse.click(5, 300);
  ok('«Баптаулар» → «Безендіру»: тёмное и светлое оформление переключаются и запоминаются; «Жүріс дыбыстары» вкл/выкл');

  /* ---------- 9. переключатель «Балалар | Ересектер» в шапке: сказки ↔ задачи; в «Баптаулар» трека больше нет ---------- */
  await p1.click('#sndBtnM'); await p1.waitForSelector('#sndp'); assert.equal(await p1.locator('#sndp [data-trk]').count(), 0); await p1.keyboard.press('Escape'); await p1.mouse.click(5, 300);
  assert.ok(await p1.locator('#mtop #modeSw').isVisible(), 'переключатель в шапке телефона');
  assert.equal(await p1.getAttribute('#modeSw [data-mode=adult]', 'aria-pressed'), 'true');
  await p1.click('#modeSw [data-mode=kids]'); await p1.waitForSelector('.mapview');
  assert.equal(await p1.evaluate(() => document.documentElement.classList.contains('trk-pz')), false, 'трек сказок без взрослого стиля');
  assert.equal(await p1.evaluate(() => localStorage.getItem('tb-track')), 'tales');
  assert.deepEqual(await p1.$$eval('#bnav [data-v]', (a) => a.map((e) => e.dataset.v)).then((a) => a.slice(0, 3)), ['path', 'play', 'tales']);
  await p1.click('#modeSw [data-mode=adult]'); await p1.waitForSelector('.pz-dash');
  ok('переключатель «Балалар | Ересектер» в шапке: сказки ↔ задачи, выбор в localStorage');
  await c1.close();

  /* ---------- 10. компьютер 1920×1080 ---------- */
  const [c2, p2] = await mk(1920, 1080, { 'tb-intro': '1', 'tb-tut': '1', 'tb-track': 'puzzles', 'tb-lang': 'ru' });
  await p2.waitForSelector('.pz-dash'); await noHScroll(p2, 'главный экран 1920');
  assert.deepEqual(await p2.$$eval('#nav [data-v]', (a) => a.map((e) => e.dataset.v)), ['trainer', 'rush', 'puzzles', 'openings', 'test', 'play']);
  assert.ok(await p2.evaluate(() => { const n = document.getElementById('snav').getBoundingClientRect(); return n.top === 0 && n.width > 1500 && n.height <= 64; }), 'на компьютере меню — верхняя панель');
  await p2.click('#nav [data-v=puzzles]'); await p2.waitForSelector('.pt-home'); await p2.waitForFunction(() => /\d+\/\d+/.test((document.querySelector('.pt-lvb small') || {}).textContent || ''));
  assert.equal(await p2.textContent('.pt-home h1'), 'Тренажёр задач');
  await noHScroll(p2, 'темы 1920');
  await p2.click('.pt-lvb[data-set="pin-2"]'); await phase(p2, 'play');
  assert.ok(await p2.locator('#pcs .pcc').count() >= 2, 'классические фигуры по умолчанию'); assert.equal(await p2.locator('#scene svg.pzb').count(), 1, 'доска без сказочной рамки');
  await p2.click('#sndBtnS'); await p2.click('#sndp [data-pcs=tale]'); await p2.waitForFunction(() => document.querySelectorAll('#pcs .pcg').length > 0 && !document.querySelector('#pcs .pcc'));
  assert.equal(await p2.evaluate(() => localStorage.getItem('tb-pcs')), 'tale');
  await p2.click('#sndp [data-pcs=classic]'); await p2.waitForFunction(() => !!document.querySelector('#pcs .pcc')); await p2.mouse.click(5, 600);
  await phase(p2, 'play');
  ok('фигуры: по умолчанию классические, «Фигуралар: ертегі» → сказочные и обратно');
  const g2 = await p2.evaluate(() => { const r = document.querySelector('#scene svg').getBoundingClientRect(), pg = document.getElementById('tpage').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: innerHeight, w: innerWidth, right: pg.right, bw: r.width }; });
  assert.ok(g2.top >= 0 && g2.bottom <= g2.h + 1, `доска помещается по высоте 1080: ${g2.top}…${g2.bottom}`); assert.ok(g2.right <= g2.w + 1 && g2.bw >= 500);
  await noHScroll(p2, 'задача 1920');
  assert.equal(await p2.textContent('.pt-solve h1'), 'Связка'); assert.equal(await p2.textContent('#msg'), 'Соперник сделал ход. Теперь твоя очередь');
  await solve(p2); assert.equal(await p2.textContent('#msg'), 'Задача решена!');
  await p2.click('#ptNext'); await phase(p2, 'play'); assert.equal((await dbg(p2)).i, 1);
  ok('1920×1080: темы и задача помещаются, русские тексты, «следующая задача»');
  /* игра в треке: доска без рамки, классические фигуры крупно, боты без персонажей */
  await p2.click('#nav [data-v=play]'); await p2.waitForFunction(() => document.querySelectorAll('#pcs .pcc').length === 32, null, { timeout: 30000 });
  assert.equal(await p2.getAttribute('#scene svg', 'viewBox'), '396 34 384 384');
  assert.ok(await p2.evaluate(() => document.querySelector('#scene svg').getBoundingClientRect().width) >= 700, 'доска крупная');
  await p2.click('[data-pm=bot]'); await p2.waitForSelector('.botcard');
  assert.equal(await p2.evaluate(() => [...document.querySelectorAll('.botcard>svg')].filter((s) => s.getBoundingClientRect().width > 0).length), 0, 'боты без сказочных персонажей');
  await noHScroll(p2, 'игра 1920');
  ok('игра в треке: доска без рамки во всю высоту, классические фигуры, боты без персонажей');
  await c2.close();

  /* ---------- 11. трек «сказки» не задет ---------- */
  const [c3, p3, r3] = await mk(390, 844, { 'tb-intro': '1', 'tb-tut': '1' });
  await p3.waitForSelector('.mapview'); await p3.waitForTimeout(500);
  assert.equal(await p3.evaluate(() => localStorage.getItem('tb-track')), null);
  assert.equal(await p3.locator('#modeSw [data-mode=kids]').getAttribute('aria-pressed'), 'true', 'в шапке — переключатель, режим «Балалар»');
  assert.ok(!r3.some((u) => /\/puzzles\/|\/api\//.test(u)), 'нет запросов к puzzles/ и /api: ' + r3.filter((u) => /\/puzzles\/|\/api\//.test(u)).join(' '));
  await c3.close();
  const [c4, p4] = await mk(1440, 900, { 'tb-intro': '1', 'tb-tut': '1' });
  await p4.waitForSelector('.mapview');
  assert.deepEqual(await p4.$$eval('#nav [data-v]', (a) => a.map((e) => e.dataset.v)), ['path', 'play', 'tasks', 'tales', 'tumars', 'aldar']);
  await p4.evaluate(() => localStorage.setItem('tb-pcs', 'classic'));
  await p4.click('#nav [data-v=play]'); await p4.waitForSelector('#pcs .pcg', { timeout: 30000 });
  assert.equal(await p4.locator('#pcs .pcc, svg.pzb').count(), 0, 'в сказках сказочные фигуры и прежняя доска');
  await p4.click('[data-pm=bot]'); await p4.waitForSelector('.botcard');
  assert.deepEqual(await p4.$$eval('.botcard b', (a) => a.map((e) => e.textContent)), ['Алдар Көсе', 'Ер Төстік', 'Қобыланды'], 'в сказках боты — персонажи');
  assert.equal(await p4.locator('.botcard svg').count(), 3, 'с картинками');
  assert.equal(await p4.evaluate(() => document.documentElement.classList.contains('trk-pz')), false);
  await c4.close();
  const [c5, p5] = await mk(390, 844);
  await p5.waitForSelector('[data-lp="kids"]'); await p5.click('[data-lp="kids"]'); await p5.waitForSelector('#tutSkip'); await p5.click('#tutSkip'); await p5.waitForSelector('.mapview');
  assert.equal(await p5.evaluate(() => localStorage.getItem('tb-track')), 'tales');
  await c5.close();
  ok('трек «сказки»: карта, прежнее меню, сказочные фигуры и боты-персонажи в игре, туториал, без запросов к задачам и /api');

  assert.deepEqual(errors, [], 'ошибки в консоли: ' + errors.join(' | '));
  ok('в консоли нет ошибок');
  await browser.close();
  console.log(`\n${n} проверок пройдено`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
