import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { requireTeacher } from '../../_lib/auth.js';
import { regenerateGroupCode } from '../../_lib/groupcode.js';
import * as v from '../../_lib/validate.js';

async function ownGroup(ctx, user) {
  const group = await ctx.db.getGroup(ctx.params.id);
  if (!group || group.teacher_id !== user.id) throw new ApiError(404, 'NOT_FOUND');
  return group;
}

export const onRequest = route({
  async GET(ctx) {
    const user = await requireTeacher(ctx);
    const group = await ownGroup(ctx, user);
    const children = await ctx.db.listChildrenOfGroup(group.id);
    return json({ group: { id: group.id, name: group.name, join_code: group.join_code, created_at: group.created_at }, children });
  },

  // { name } — переименовать; { regenerate_code: true } — выдать новый join-код (старый перестаёт работать).
  async PUT(ctx) {
    const user = await requireTeacher(ctx);
    const group = await ownGroup(ctx, user);
    const body = await readJson(ctx.request);
    let { name, join_code } = group;
    if (body.name !== undefined) {
      name = v.groupName(body.name);
      await ctx.db.updateGroupName(group.id, name);
    }
    if (body.regenerate_code === true) join_code = await regenerateGroupCode(ctx, group.id);
    return json({ group: { id: group.id, name, join_code, created_at: group.created_at } });
  },

  async DELETE(ctx) {
    const user = await requireTeacher(ctx);
    const group = await ownGroup(ctx, user);
    await ctx.db.deleteGroup(group.id);
    return json({ ok: true });
  },
});
