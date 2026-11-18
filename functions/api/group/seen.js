import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { groupFromToken } from '../../_lib/grouptoken.js';

// Ребёнок выбрал себя на устройстве: отметка «последний вход».
export const onRequest = route({
  async POST(ctx) {
    const groupId = await groupFromToken(ctx);
    const body = await readJson(ctx.request);
    const child = typeof body.child_id === 'string' ? await ctx.db.getChild(body.child_id) : null;
    if (!child || child.group_id !== groupId) throw new ApiError(404, 'NOT_FOUND');
    await ctx.db.touchChild(child.id, ctx.now);
    return json({ ok: true });
  },
});
