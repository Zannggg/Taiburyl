import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import * as v from '../../../_lib/validate.js';
import { MAX_SPACE_CHILDREN, publicSpaceChild, requireSpace } from '../../../_lib/space.js';
import { checkChildName, spaceSubject } from '../../../_lib/childname.js';

export const onRequest = route({
  async POST(ctx) {
    const space = await requireSpace(ctx);
    const body = await readJson(ctx.request);
    const avatar = v.oneOf(body.avatar, v.AVATARS, 'INVALID_AVATAR', 'avatar');
    const max = MAX_SPACE_CHILDREN[space.type];
    if ((await ctx.db.countSpaceChildren(space.id)) >= max) throw new ApiError(409, 'CHILD_LIMIT', { max });
    const nickname = await checkChildName(ctx, body, spaceSubject(space));   // имя или ник из списка
    const id = await ctx.db.createSpaceChild(space.id, nickname, avatar, ctx.now);
    const row = await ctx.db.getSpaceChild(space.id, id);
    return json({ child: publicSpaceChild(row || { id, nickname, avatar, created_at: ctx.now }) }, 201);
  },
});
