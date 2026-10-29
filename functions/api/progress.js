import { ApiError, json, readJson, route } from '../_lib/http.js';
import { loadChild, requireUser } from '../_lib/auth.js';
import * as v from '../_lib/validate.js';

export const onRequest = route({
  // ?child_id=… — один ребёнок; без параметра — все видимые дети.
  async GET(ctx) {
    const user = await requireUser(ctx);
    const childId = ctx.url.searchParams.get('child_id');
    let ids;
    if (childId) ids = [(await loadChild(ctx, user, childId)).id];
    else ids = (await ctx.db.listChildrenVisible(user.id)).map((c) => c.id);
    return json({ items: await ctx.db.listProgress(ids) });
  },

  // { child_id, items: [{aul_id, task_id, status, stars, tumar_id?}] } — пачка до 500 записей.
  // Слияние безопасно для повторов: solved не откатывается, звёзды берутся максимальные.
  async PUT(ctx) {
    const user = await requireUser(ctx);
    const body = await readJson(ctx.request);
    const child = await loadChild(ctx, user, body.child_id); // преподаватель может писать детям своих групп
    const items = v.progressItems(body.items);
    const res = await ctx.db.upsertProgress(child.id, items, ctx.now, v.MAX_PROGRESS_PER_CHILD);
    if (!res) throw new ApiError(409, 'PROGRESS_LIMIT', { max: v.MAX_PROGRESS_PER_CHILD });
    return json({ ok: true, saved: res.saved });
  },
});
