import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { HW_COUNTS, MAX_ACTIVE_HOMEWORK, MAX_HOMEWORK_DAYS, PUZZLE_ID_RE, PUZZLE_THEMES, publicHomework, requireSpace } from '../../../_lib/space.js';
import * as v from '../../../_lib/validate.js';

export const onRequest = route({
  // Домашнее задание группе «играющих»: тема, уровень, 5/10/15 задач (id выбирает кабинет из puzzles/<тема>-<уровень>.json), срок.
  async POST(ctx) {
    const space = await requireSpace(ctx);
    if (space.type !== 'group') throw new ApiError(403, 'GROUP_ONLY');
    const body = await readJson(ctx.request);
    const theme = v.oneOf(body.theme, PUZZLE_THEMES, 'BAD_REQUEST', 'theme');
    const level = body.level;
    if (![1, 2, 3].includes(level)) throw new ApiError(400, 'BAD_REQUEST', { field: 'level' });
    const ids = body.puzzle_ids;
    if (!Array.isArray(ids) || !HW_COUNTS.includes(ids.length) || new Set(ids).size !== ids.length
      || !ids.every((x) => typeof x === 'string' && PUZZLE_ID_RE.test(x))) throw new ApiError(400, 'BAD_REQUEST', { field: 'puzzle_ids' });
    const due = body.due_at;
    if (!Number.isInteger(due) || due < ctx.now - 86400 || due > ctx.now + MAX_HOMEWORK_DAYS * 86400) throw new ApiError(400, 'BAD_REQUEST', { field: 'due_at' });
    if ((await ctx.db.countActiveHomework(space.id, ctx.now)) >= MAX_ACTIVE_HOMEWORK) throw new ApiError(409, 'HW_LIMIT', { max: MAX_ACTIVE_HOMEWORK });
    const id = await ctx.db.createHomework({ groupId: space.id, theme, level, puzzleIds: ids, dueAt: due, now: ctx.now });
    return json({ homework: publicHomework(await ctx.db.getHomework(space.id, id)) }, 201);
  },
});
