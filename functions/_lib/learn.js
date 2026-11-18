// Проверка итогов тренажёра и отчётов теста «Талдау» — общая для ребёнка группы (/api/group/*) и взрослого «для себя» (/api/self/*).
import { ApiError } from './http.js';
import { PUZZLE_ID_RE, PUZZLE_THEMES } from './space.js';
import * as v from './validate.js';

const n99 = (x, f) => { if (!Number.isInteger(x) || x < 0 || x > 99) throw new ApiError(400, 'BAD_REQUEST', { field: f }); return x; };

// { items: [{ puzzle_id, theme, level, solved: bool, errors, hints }] } — до 50 штук
export function parseAttempts(body) {
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 50) throw new ApiError(400, 'BAD_REQUEST', { field: 'items' });
  return body.items.map((it) => {
    if (!it || typeof it !== 'object' || typeof it.puzzle_id !== 'string' || !PUZZLE_ID_RE.test(it.puzzle_id)) throw new ApiError(400, 'BAD_REQUEST', { field: 'puzzle_id' });
    if (![1, 2, 3].includes(it.level)) throw new ApiError(400, 'BAD_REQUEST', { field: 'level' });
    return { puzzle_id: it.puzzle_id, theme: v.oneOf(it.theme, PUZZLE_THEMES, 'BAD_REQUEST', 'theme'), level: it.level,
      solved: it.solved === true ? 1 : 0, errors: n99(it.errors, 'errors'), hints: n99(it.hints, 'hints') };
  });
}

// { rating: 100–3000, solved: 0–total, total: 1–15, themes: { <тема>: 0 | 1 } } → поля для db.addAssessment
export function parseAssessment(body) {
  const int = (x, lo, hi, f) => { if (!Number.isInteger(x) || x < lo || x > hi) throw new ApiError(400, 'BAD_REQUEST', { field: f }); return x; };
  const rating = int(body.rating, 100, 3000, 'rating'), total = int(body.total, 1, 15, 'total'), solved = int(body.solved, 0, total, 'solved');
  const th = body.themes;
  if (!th || typeof th !== 'object' || Array.isArray(th)) throw new ApiError(400, 'BAD_REQUEST', { field: 'themes' });
  const keys = Object.keys(th);
  if (!keys.length || keys.length > 15 || keys.some((k) => !PUZZLE_THEMES.includes(k) || (th[k] !== 0 && th[k] !== 1))) throw new ApiError(400, 'BAD_REQUEST', { field: 'themes' });
  return { rating, solved, total, themes: JSON.stringify(Object.fromEntries(keys.map((k) => [k, th[k]]))) };
}
