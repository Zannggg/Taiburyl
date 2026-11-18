import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { requireUser } from '../../_lib/auth.js';
import { parseAttempts } from '../../_lib/learn.js';
import { MAX_ATTEMPTS_PER_CHILD } from '../group/attempt.js';
import { selfChild } from './index.js';

// Итоги задач тренажёра взрослого «для себя» (для слабых тем на «Менің прогресім»): { items: [...] } до 50.
export const onRequest = route({
  async POST(ctx) {
    const user = await requireUser(ctx);
    const items = parseAttempts(await readJson(ctx.request));
    const id = await selfChild(ctx, user, true);
    if ((await ctx.db.countAttempts(id)) + items.length > MAX_ATTEMPTS_PER_CHILD) throw new ApiError(409, 'PROGRESS_LIMIT', { max: MAX_ATTEMPTS_PER_CHILD });
    for (const it of items) await ctx.db.addAttempt(id, it, ctx.now);
    return json({ ok: true });
  },
});
