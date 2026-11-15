import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { requireTeacher, requireUser } from '../../_lib/auth.js';
import { createGroupWithCode } from '../../_lib/groupcode.js';
import * as v from '../../_lib/validate.js';

export const onRequest = route({
  // Учитель — его группы; родитель — семьи, привязанные к аккаунту по ключу (P5)
  async GET(ctx) {
    const user = await requireUser(ctx);
    return json({ groups: await ctx.db.listGroups(user.id) });
  },

  async POST(ctx) {
    const user = await requireTeacher(ctx);
    const body = await readJson(ctx.request);
    const name = v.groupName(body.name);
    if ((await ctx.db.countGroups(user.id)) >= v.MAX_GROUPS_PER_TEACHER) {
      throw new ApiError(409, 'GROUP_LIMIT', { max: v.MAX_GROUPS_PER_TEACHER });
    }
    const group = await createGroupWithCode(ctx, user.id, name);
    return json({ group: { id: group.id, name, join_code: group.join_code, children_count: 0, created_at: ctx.now } }, 201);
  },
});
