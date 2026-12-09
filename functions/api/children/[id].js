import { json, readJson, route } from '../../_lib/http.js';
import { loadChild, publicChild, requireUser } from '../../_lib/auth.js';
import { resolveGroupId } from '../../_lib/groupref.js';
import * as v from '../../_lib/validate.js';
import { checkChildName } from '../../_lib/childname.js';

export const onRequest = route({
  async GET(ctx) {
    const user = await requireUser(ctx);
    const child = await loadChild(ctx, user, ctx.params.id);
    return json({ child: publicChild(child, user.id) });
  },

  // Менять и удалять ребёнка может только владелец; преподаватель группы его только видит.
  async PUT(ctx) {
    const user = await requireUser(ctx);
    const child = await loadChild(ctx, user, ctx.params.id, { write: true });
    const body = await readJson(ctx.request);
    const nickname = body.nickname === undefined ? child.nickname : await checkChildName(ctx, body, { userId: user.id }, child.nickname);
    const avatar = body.avatar === undefined ? child.avatar : v.oneOf(body.avatar, v.AVATARS, 'INVALID_AVATAR', 'avatar');
    const groupId = await resolveGroupId(ctx, user, body, child.group_id);
    await ctx.db.updateChild(child.id, nickname, avatar, groupId);
    return json({ child: publicChild(await ctx.db.getChild(child.id), user.id) });
  },

  async DELETE(ctx) {
    const user = await requireUser(ctx);
    const child = await loadChild(ctx, user, ctx.params.id, { write: true });
    await ctx.db.deleteChild(child.id);
    return json({ ok: true });
  },
});
