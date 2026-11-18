import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { groupFromToken } from '../../_lib/grouptoken.js';
import * as v from '../../_lib/validate.js';

async function childInGroup(ctx, groupId, childId) {
  const child = typeof childId === 'string' ? await ctx.db.getChild(childId) : null;
  if (!child || child.group_id !== groupId) throw new ApiError(404, 'NOT_FOUND');
  return child;
}

export const onRequest = route({
  async GET(ctx) {
    const groupId = await groupFromToken(ctx);
    const child = await childInGroup(ctx, groupId, ctx.url.searchParams.get('child_id'));
    return json({ items: await ctx.db.listProgress([child.id]) });
  },

  async PUT(ctx) {
    const groupId = await groupFromToken(ctx);
    const body = await readJson(ctx.request);
    const child = await childInGroup(ctx, groupId, body.child_id);
    const items = v.progressItems(body.items);
    const res = await ctx.db.upsertProgress(child.id, items, ctx.now, v.MAX_PROGRESS_PER_CHILD);
    await ctx.db.touchChild(child.id, ctx.now);
    if (!res) throw new ApiError(409, 'PROGRESS_LIMIT', { max: v.MAX_PROGRESS_PER_CHILD });
    return json({ ok: true, saved: res.saved });
  },
});
