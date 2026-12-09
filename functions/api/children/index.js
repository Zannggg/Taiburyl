import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { limit, publicChild, requireUser } from '../../_lib/auth.js';
import { resolveGroupId } from '../../_lib/groupref.js';
import * as v from '../../_lib/validate.js';
import { checkChildName } from '../../_lib/childname.js';

export const onRequest = route({
  // Свои дети; у преподавателя — ещё и дети его групп.
  async GET(ctx) {
    const user = await requireUser(ctx);
    const rows = await ctx.db.listChildrenVisible(user.id);
    return json({ children: rows.map((c) => publicChild(c, user.id)) });
  },

  async POST(ctx) {
    const user = await requireUser(ctx);
    const body = await readJson(ctx.request);
    if (user.self_learner) throw new ApiError(403, 'PARENT_ONLY');   // у роли «для себя» нет детей
    const avatar = v.oneOf(body.avatar, v.AVATARS, 'INVALID_AVATAR', 'avatar');
    if ((await ctx.db.countChildren(user.id)) >= v.MAX_CHILDREN[user.role]) {
      throw new ApiError(409, 'CHILD_LIMIT', { max: v.MAX_CHILDREN[user.role] });
    }
    const groupId = await resolveGroupId(ctx, user, body, null);
    const nickname = await checkChildName(ctx, body, { userId: user.id });
    const id = await ctx.db.createChild(user.id, nickname, avatar, groupId, ctx.now);
    return json({ child: publicChild(await ctx.db.getChild(id), user.id) }, 201);
  },
});
