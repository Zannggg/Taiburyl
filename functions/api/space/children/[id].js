import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import * as v from '../../../_lib/validate.js';
import { publicSpaceChild, requireSpace } from '../../../_lib/space.js';
import { checkChildName, spaceSubject } from '../../../_lib/childname.js';

async function load(ctx) {
  const space = await requireSpace(ctx);
  const child = await ctx.db.getSpaceChild(space.id, ctx.params.id);
  if (!child) throw new ApiError(404, 'NOT_FOUND');
  return { child, space };
}

export const onRequest = route({
  async PUT(ctx) {
    const { child, space } = await load(ctx);
    const body = await readJson(ctx.request);
    const nickname = body.nickname === undefined ? child.nickname : await checkChildName(ctx, body, spaceSubject(space), child.nickname);
    const avatar = body.avatar === undefined ? child.avatar : v.oneOf(body.avatar, v.AVATARS, 'INVALID_AVATAR', 'avatar');
    await ctx.db.renameSpaceChild(child.id, nickname, avatar);
    return json({ child: publicSpaceChild({ ...child, nickname, avatar }) });
  },

  async DELETE(ctx) {
    const { child } = await load(ctx);
    await ctx.db.deleteChild(child.id);
    return json({ ok: true });
  },
});
