import { ApiError, json, route } from '../../../_lib/http.js';
import { requireSpace } from '../../../_lib/space.js';

export const onRequest = route({
  async DELETE(ctx) {
    const space = await requireSpace(ctx);
    const hw = await ctx.db.getHomework(space.id, String(ctx.params.id || ''));
    if (!hw) throw new ApiError(404, 'NOT_FOUND');
    await ctx.db.deleteHomework(hw.id);
    return json({ ok: true });
  },
});
