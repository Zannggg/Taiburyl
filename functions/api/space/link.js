import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { requireTeacher } from '../../_lib/auth.js';
import { KEY_FAILS, KEY_FAIL_WINDOW, keyHash } from '../../_lib/space.js';
import { guardFailures, recordFailure } from '../../_lib/auth.js';
import { normalizeKey } from '../../_lib/codes.js';
import * as v from '../../_lib/validate.js';

export const onRequest = route({
  // Привязать группу по ключу к аккаунту учителя: { key }. Ключ продолжает работать, группа появляется в «Менің топтарым».
  async POST(ctx) {
    const user = await requireTeacher(ctx);
    const body = await readJson(ctx.request);
    await guardFailures(ctx, 'space-key-fail', ctx.ip, KEY_FAILS);
    const key = normalizeKey(typeof body.key === 'string' ? body.key : '');
    const g = key ? await ctx.db.getSpaceByKeyHash(await keyHash(key)) : null;
    if (!g) { await recordFailure(ctx, 'space-key-fail', ctx.ip, KEY_FAIL_WINDOW); throw new ApiError(404, 'KEY_INVALID'); }
    if (g.type !== 'group') throw new ApiError(403, 'GROUP_ONLY');
    if (g.teacher_id && g.teacher_id !== user.id) throw new ApiError(409, 'GROUP_TAKEN');
    if (!g.teacher_id) {
      if ((await ctx.db.countGroups(user.id)) >= v.MAX_GROUPS_PER_TEACHER) throw new ApiError(409, 'GROUP_LIMIT', { max: v.MAX_GROUPS_PER_TEACHER });
      await ctx.db.linkGroup(g.id, user.id);
    }
    await ctx.db.touchSpace(g.id, ctx.now);
    return json({ group: { id: g.id, name: g.name, type: g.type, track: g.track || 'tales' } });
  },
});
