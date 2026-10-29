// Как ребёнок попадает в группу: преподаватель указывает свою группу (group_id),
// родитель вводит join-код преподавателя (join_code). group_id: null — отвязать.
import { ApiError } from './http.js';
import { limit } from './auth.js';
import { normalizeCode } from './codes.js';

export async function resolveGroupId(ctx, user, body, current) {
  if (body.join_code !== undefined && body.join_code !== null) {
    await limit(ctx, 'child-join', user.id, 20, 3600);
    const group = await ctx.db.getGroupByCode(normalizeCode(body.join_code));
    if (!group) throw new ApiError(404, 'GROUP_CODE_INVALID', { field: 'join_code' });
    return group.id;
  }
  if (body.group_id === undefined) return current;
  if (body.group_id === null) return null;
  const group = typeof body.group_id === 'string' ? await ctx.db.getGroup(body.group_id) : null;
  if (!group || group.teacher_id !== user.id) throw new ApiError(404, 'NOT_FOUND', { field: 'group_id' });
  return group.id;
}
