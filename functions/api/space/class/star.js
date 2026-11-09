import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import * as v from '../../../_lib/validate.js';
import { requireSpace } from '../../../_lib/space.js';

export const MAX_STARS_PER_AUL = 60;

export const onRequest = route({
  // Режим класса: учитель дал ребёнку звёздочку за решённую у доски задачу.
  async POST(ctx) {
    const space = await requireSpace(ctx);
    if (space.type !== 'group') throw new ApiError(403, 'GROUP_ONLY');
    const body = await readJson(ctx.request);
    const aul = v.id(body.aul_id, 'aul_id');
    const child = await ctx.db.getSpaceChild(space.id, typeof body.child_id === 'string' ? body.child_id : '');
    if (!child) throw new ApiError(404, 'NOT_FOUND');
    if ((await ctx.db.countClassStars(child.id, aul)) >= MAX_STARS_PER_AUL) throw new ApiError(409, 'PROGRESS_LIMIT', { max: MAX_STARS_PER_AUL });
    await ctx.db.addClassStar(space.id, child.id, aul, ctx.now);
    return json({ ok: true });
  },
});
