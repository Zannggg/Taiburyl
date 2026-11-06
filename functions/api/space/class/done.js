import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import * as v from '../../../_lib/validate.js';
import { requireSpace } from '../../../_lib/space.js';

export const onRequest = route({
  // Режим класса: аул пройден группой. У детей этой группы он открыт.
  async POST(ctx) {
    const space = await requireSpace(ctx);
    if (space.type !== 'group') throw new ApiError(403, 'GROUP_ONLY');
    const body = await readJson(ctx.request);
    await ctx.db.markClassAul(space.id, v.id(body.aul_id, 'aul_id'), ctx.now);
    return json({ class_auls: (await ctx.db.listClassAuls(space.id)).map((r) => r.aul_id) });
  },
});
