import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { requireSpace } from '../../../_lib/auth.js';
import * as v from '../../../_lib/validate.js';

async function ownChild(ctx, space) {
  const child = await ctx.db.getChild(ctx.params.id);
  if (!child || child.group_id !== space.id) throw new ApiError(404, 'NOT_FOUND');
  return child;
}

export const onRequest = route({
  async PUT(ctx) {
    const space = await requireSpace(ctx);
    const child = await ownChild(ctx, space);
    const body = await readJson(ctx.request);
    const nickname = body.nickname === undefined ? child.nickname : v.nickname(body.nickname);
    const avatar = body.avatar === undefined ? child.avatar : v.oneOf(body.avatar, v.AVATARS, 'INVALID_AVATAR', 'avatar');
    await ctx.db.updateSpaceChild(space.id, child.id, nickname, avatar);
    return json({ child: { id: child.id, nickname, avatar } });
  },

  async DELETE(ctx) {
    const space = await requireSpace(ctx);
    const child = await ownChild(ctx, space);
    await ctx.db.deleteChild(child.id);
    return json({ ok: true });
  },
});
