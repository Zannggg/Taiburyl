import { ApiError } from './http.js';
import { limit } from './auth.js';
import { sha256Hex } from './crypto.js';

// Токен группы: Authorization: Bearer <token>. Даёт доступ только к детям этой группы или семьи.
export async function groupFromToken(ctx) {
  const m = /^Bearer (\S+)$/.exec(ctx.request.headers.get('authorization') || '');
  const hash = m ? await sha256Hex(m[1]) : null;
  const row = hash ? await ctx.db.getGroupToken(hash, ctx.now) : null;
  if (!row) throw new ApiError(401, 'GROUP_TOKEN_INVALID');
  await limit(ctx, 'gprog', hash, 600, 600);
  await ctx.db.touchGroup(row.group_id, ctx.now);
  return row.group_id;
}
