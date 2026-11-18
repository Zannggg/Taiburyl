import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { requireSpace } from '../../../_lib/auth.js';
import * as v from '../../../_lib/validate.js';

export const onRequest = route({
  async POST(ctx) {
    const space = await requireSpace(ctx);
    const body = await readJson(ctx.request);
    const nickname = v.nickname(body.nickname);
    const avatar = v.oneOf(body.avatar, v.AVATARS, 'INVALID_AVATAR', 'avatar');
    const max = v.MAX_CHILDREN_SPACE[space.type];
    if ((await ctx.db.countGroupChildren(space.id)) >= max) throw new ApiError(409, 'CHILD_LIMIT', { max });
    const id = await ctx.db.createSpaceChild(space.id, nickname, avatar, ctx.now);
    return json({ child: { id, nickname, avatar, created_at: ctx.now, last_seen_at: null, auls_done: 0, class_stars: 0 } }, 201);
  },
});
