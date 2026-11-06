import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { limit } from '../../_lib/auth.js';
import { sha256Hex } from '../../_lib/crypto.js';
import * as v from '../../_lib/validate.js';

// Токен группы: Authorization: Bearer <token>. Даёт доступ только к детям этой группы.
async function groupFromToken(ctx) { // → строка токена { group_id, place }
  const m = /^Bearer (\S+)$/.exec(ctx.request.headers.get('authorization') || '');
  const hash = m ? await sha256Hex(m[1]) : null;
  const row = hash ? await ctx.db.getGroupToken(hash, ctx.now) : null;
  if (!row) throw new ApiError(401, 'GROUP_TOKEN_INVALID');
  await limit(ctx, 'gprog', hash, 600, 600);
  return row;
}

async function childInGroup(ctx, groupId, childId) {
  const child = typeof childId === 'string' ? await ctx.db.getChild(childId) : null;
  if (!child || child.group_id !== groupId) throw new ApiError(404, 'NOT_FOUND');
  return child;
}

export const onRequest = route({
  async GET(ctx) {
    const { group_id: groupId } = await groupFromToken(ctx);
    const child = await childInGroup(ctx, groupId, ctx.url.searchParams.get('child_id'));
    return json({ items: await ctx.db.listProgress([child.id]) });
  },

  async PUT(ctx) {
    const { group_id: groupId, place } = await groupFromToken(ctx);
    const body = await readJson(ctx.request);
    const child = await childInGroup(ctx, groupId, body.child_id);
    const items = v.progressItems(body.items);
    const res = await ctx.db.upsertProgress(child.id, items, ctx.now, v.MAX_PROGRESS_PER_CHILD);
    if (!res) throw new ApiError(409, 'PROGRESS_LIMIT', { max: v.MAX_PROGRESS_PER_CHILD });
    // последний вход и место занятий; активность группы/семьи (иначе через 60 дней её удалит автоочистка)
    await ctx.db.markChildSeen(child.id, place, ctx.now);
    await ctx.db.touchSpace(groupId, ctx.now);
    return json({ ok: true, saved: res.saved });
  },
});
