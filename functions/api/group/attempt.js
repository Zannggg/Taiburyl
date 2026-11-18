import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { tokenRow } from './me.js';
import { parseAttempts } from '../../_lib/learn.js';

export const MAX_ATTEMPTS_PER_CHILD = 4000;   // задач в тренажёре ~3000

export const onRequest = route({
  // Итог работы ребёнка над задачей тренажёра (для кабинета: ошибки, подсказки, слабые темы).
  // { child_id, items: [{ puzzle_id, theme, level, solved: bool, errors, hints }] } — до 50 штук (очередь с устройства без сети).
  async POST(ctx) {
    const row = await tokenRow(ctx);
    const body = await readJson(ctx.request);
    const child = typeof body.child_id === 'string' ? await ctx.db.getChild(body.child_id) : null;
    if (!child || child.group_id !== row.group_id) throw new ApiError(404, 'NOT_FOUND');
    const items = parseAttempts(body);
    if ((await ctx.db.countAttempts(child.id)) + items.length > MAX_ATTEMPTS_PER_CHILD) throw new ApiError(409, 'PROGRESS_LIMIT', { max: MAX_ATTEMPTS_PER_CHILD });
    for (const it of items) await ctx.db.addAttempt(child.id, it, ctx.now);
    await ctx.db.markChildSeen(child.id, ctx.now);
    await ctx.db.touchSpace(row.group_id, ctx.now);
    return json({ ok: true });
  },
});
