import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { requireSpace } from '../../../_lib/auth.js';
import * as v from '../../../_lib/validate.js';

// Режим класса: учитель даёт звёздочку ребёнку, решавшему у доски.
export const onRequest = route({
  async POST(ctx) {
    const space = await requireSpace(ctx);
    if (space.type !== 'group') throw new ApiError(403, 'GROUP_ONLY');
    const body = await readJson(ctx.request);
    const aulId = v.id(body.aul_id, 'aul_id');
    const child = typeof body.child_id === 'string' ? await ctx.db.getChild(body.child_id) : null;
    if (!child || child.group_id !== space.id) throw new ApiError(404, 'NOT_FOUND');
    await ctx.db.addClassStar(child.id, aulId);
    return json({ ok: true });
  },
});
