/* Шахматные часы для раздела «Ойын / Игра»: чистая логика без DOM и таймеров.
   Время считает вызывающий код и передаёт сюда `now` (performance.now(), мс) — так часы не зависят от setInterval,
   не «прыгают» при перерисовке или повороте экрана и проверяются в node:test с поддельным временем.
   Часы: {base, inc, left:{w,b}, run:'w'|'b'|null, t0, paused, flag:'w'|'b'|null, log:[остаток после каждого хода]} */
(function (root) {
  'use strict';
  /* готовые контроли: [минуты, добавка в секундах] */
  const PRESETS = [['1+0', 1, 0], ['3+2', 3, 2], ['5+0', 5, 0], ['10+0', 10, 0], ['15+10', 15, 10], ['30+0', 30, 0]];
  const MIN_MAX = 180, INC_MAX = 60;

  function create(minutes, incSec) {
    const base = Math.round(minutes * 60000), inc = Math.round(incSec * 1000);
    return { base, inc, left: { w: base, b: base }, run: null, t0: 0, paused: false, flag: null, log: [] };
  }
  /* разбор «своего» контроля: целые минуты 1…180, добавка 0…60 с; иначе null */
  function custom(min, inc) {
    const m = Number(min), i = Number(inc);
    if (!Number.isInteger(m) || !Number.isInteger(i) || m < 1 || m > MIN_MAX || i < 0 || i > INC_MAX) return null;
    return [m, i];
  }
  /* ключ контроля → [минуты, добавка] или null (без часов) */
  function spec(key, cMin, cInc) {
    if (key === 'c') return custom(cMin, cInc);
    const p = PRESETS.find((x) => x[0] === key);
    return p ? [p[1], p[2]] : null;
  }
  const other = (s) => (s === 'w' ? 'b' : 'w');
  /* остаток стороны на момент now */
  function left(c, side, now) {
    let v = c.left[side];
    if (c.run === side && !c.paused) v -= now - c.t0;
    return Math.max(0, v);
  }
  /* проверка флажка: время идущей стороны кончилось → c.flag, часы встают; возвращает сторону или null */
  function check(c, now) {
    if (c.flag) return c.flag;
    if (!c.run || c.paused) return null;
    if (c.left[c.run] - (now - c.t0) <= 0) { c.left[c.run] = 0; c.flag = c.run; c.run = null; return c.flag; }
    return null;
  }
  /* сторона side сделала ход: списать время, добавить инкремент, пустить часы соперника.
     Первый ход партии (часы ещё стоят) только запускает часы соперника, без добавки. false — флажок упал раньше хода. */
  function press(c, side, now) {
    if (c.flag || c.paused) return false;
    if (c.run === side) {
      const v = c.left[side] - (now - c.t0);
      if (v <= 0) { c.left[side] = 0; c.flag = side; c.run = null; return false; }
      c.left[side] = v + c.inc;
    }
    c.log.push(c.left[side]);
    c.run = other(side); c.t0 = now;
    return true;
  }
  function pause(c, now) {
    if (!c.run || c.paused || c.flag) return;
    c.left[c.run] = Math.max(0, c.left[c.run] - (now - c.t0)); c.paused = true;
  }
  function resume(c, now) { if (c.paused) { c.paused = false; c.t0 = now; } }
  /* конец партии не по времени: зафиксировать остатки и остановить */
  function stop(c, now) {
    if (c.run && !c.paused) c.left[c.run] = Math.max(0, c.left[c.run] - (now - c.t0));
    c.run = null; c.paused = false;
  }
  /* формат: ≥ 1 ч — 1:05:00; ≥ 10 с — 4:59; < 10 с — 0:09.4 (десятые, вниз) */
  function fmt(ms) {
    ms = Math.max(0, ms);
    if (ms < 10000) { const d = Math.floor(ms / 100); return `0:0${Math.floor(d / 10)}.${d % 10}`; }
    const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  }
  const low = (ms) => ms < 10000;
  /* итог по времени: у соперника упавшей стороны только король — ничья (ему нечем поставить мат), иначе он победил.
     board — chess.js board(): массив 8×8 из {type, color} | null */
  function timeResult(flagSide, board) {
    const opp = other(flagSide);
    const onlyKing = !board.flat().some((p) => p && p.color === opp && p.type !== 'k');
    return { loser: flagSide, winner: onlyKing ? null : opp, draw: onlyKing };
  }

  const api = { PRESETS, MIN_MAX, INC_MAX, create, custom, spec, left, check, press, pause, resume, stop, fmt, low, timeResult };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TBClock = api;
})(typeof window !== 'undefined' ? window : globalThis);
