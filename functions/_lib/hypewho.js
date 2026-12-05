// Кто играет: ребёнок группы (Bearer-токен устройства + child_id), взрослый (сессия → «свой профиль») или гость (null).
import { ApiError } from './http.js';
import { currentUser, limit } from './auth.js';
import { sha256Hex } from './crypto.js';
import { adminIds } from './subs.js';

export async function hypeOn(ctx) {
  if (!(await ctx.db.hypeReady())) throw new ApiError(503, 'NOT_AVAILABLE');
}

// childId — из тела или ?child_id= (нужен только ребёнку группы)
export async function who(ctx, childId) {
  const m = /^Bearer (\S+)$/.exec(ctx.request.headers.get('authorization') || '');
  if (m) {
    const hash = await sha256Hex(m[1]);
    const row = await ctx.db.getGroupToken(hash, ctx.now);
    if (!row) throw new ApiError(401, 'GROUP_TOKEN_INVALID');
    await limit(ctx, 'hype-tok', hash, 600, 600);
    const child = typeof childId === 'string' ? await ctx.db.getChild(childId.slice(0, 64)) : null;
    if (!child || child.group_id !== row.group_id) throw new ApiError(404, 'NOT_FOUND');
    return { kind: 'kid', child_id: child.id, group_id: row.group_id, nick: child.nickname };
  }
  const user = await currentUser(ctx);
  if (!user) return null;
  if (!(await ctx.db.selfReady())) return null;
  const id = await ctx.db.ensureSelfChild(user.id, ctx.now);   // любой взрослый аккаунт играет от «своего профиля»
  return { kind: 'adult', child_id: id, user, nick: user.nick || null, hidden: user.lb_hidden | 0 };
}

export async function isAdmin(ctx) {
  const user = await currentUser(ctx);
  return !!(user && adminIds(ctx.env).includes(String(user.id)));
}
