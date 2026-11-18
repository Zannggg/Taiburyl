import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { requireSpace } from '../../../_lib/auth.js';
import * as v from '../../../_lib/validate.js';

// Режим класса: аул пройден группой. Повтор безопасен.
export const onRequest = route({
  async POST(ctx) {
    const space = await requireSpace(ctx);
    if (space.type !== 'group') throw new ApiError(403, 'GROUP_ONLY');
    const body = await readJson(ctx.request);
    await ctx.db.completeClassAul(space.id, v.id(body.aul_id, 'aul_id'), ctx.now);
    return json({ ok: true, class_auls: await ctx.db.listClassAuls(space.id) });
  },
});
