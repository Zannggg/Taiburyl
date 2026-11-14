import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { tokenRow } from './me.js';
import { PUZZLE_ID_RE, PUZZLE_THEMES } from '../../_lib/space.js';
import * as v from '../../_lib/validate.js';

export const MAX_ATTEMPTS_PER_CHILD = 4000;   // задач в тренажёре ~3000
const n99 = (x, f) => { if (!Number.isInteger(x) || x < 0 || x > 99) throw new ApiError(400, 'BAD_REQUEST', { field: f }); return x; };

export const onRequest = route({
  // Итог работы ребёнка над задачей тренажёра (для кабинета: ошибки, подсказки, слабые темы).
  // { child_id, items: [{ puzzle_id, theme, level, solved: bool, errors, hints }] } — до 50 штук (очередь с устройства без сети).
  async POST(ctx) {
    const row = await tokenRow(ctx);
    const body = await readJson(ctx.request);
    const child = typeof body.child_id === 'string' ? await ctx.db.getChild(body.child_id) : null;
    if (!child || child.group_id !== row.group_id) throw new ApiError(404, 'NOT_FOUND');
    if (!Array.isArray(body.items) || !body.items.length || body.items.length > 50) throw new ApiError(400, 'BAD_REQUEST', { field: 'items' });
    const items = body.items.map((it) => {
      if (!it || typeof it !== 'object' || typeof it.puzzle_id !== 'string' || !PUZZLE_ID_RE.test(it.puzzle_id)) throw new ApiError(400, 'BAD_REQUEST', { field: 'puzzle_id' });
      if (![1, 2, 3].includes(it.level)) throw new ApiError(400, 'BAD_REQUEST', { field: 'level' });
      return { puzzle_id: it.puzzle_id, theme: v.oneOf(it.theme, PUZZLE_THEMES, 'BAD_REQUEST', 'theme'), level: it.level,
        solved: it.solved === true ? 1 : 0, errors: n99(it.errors, 'errors'), hints: n99(it.hints, 'hints') };
    });
    if ((await ctx.db.countAttempts(child.id)) + items.length > MAX_ATTEMPTS_PER_CHILD) throw new ApiError(409, 'PROGRESS_LIMIT', { max: MAX_ATTEMPTS_PER_CHILD });
    for (const it of items) await ctx.db.addAttempt(child.id, it, ctx.now);
    await ctx.db.markChildSeen(child.id, ctx.now);
    await ctx.db.touchSpace(row.group_id, ctx.now);
    return json({ ok: true });
  },
});
