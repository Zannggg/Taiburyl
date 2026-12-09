// POST /api/admin/hide { kind: 'event' | 'week', id, hidden: bool } — «Жасыру / Скрыть» строку таблицы лидеров (только ADMIN_USER_IDS).
// event — участник челленджа (id из board); week — взрослый в недельной таблице (id «своего профиля» из board): скрыт админом (lb_hidden = 2),
// сам открыть себя он уже не может.
import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { requireAdmin } from '../../_lib/subs.js';
import { hypeOn } from '../../_lib/hypewho.js';

export const onRequest = route({
  async POST(ctx) {
    await requireAdmin(ctx); await hypeOn(ctx);
    const b = await readJson(ctx.request);
    if (typeof b.id !== 'string' || typeof b.hidden !== 'boolean') throw new ApiError(400, 'BAD_REQUEST', { field: 'id' });
    if (b.kind === 'event') {
      const p = await ctx.db.getEventPlayer(b.id.slice(0, 64));
      if (!p) throw new ApiError(404, 'NOT_FOUND');
      await ctx.db.setEventPlayerHidden(p.id, b.hidden ? 1 : 0);
    } else if (b.kind === 'week') {
      const c = await ctx.db.hypePlayer(b.id.slice(0, 64));
      if (!c || !c.owner_id || !c.is_self) throw new ApiError(404, 'NOT_FOUND');
      await ctx.db.setLbHiddenByAdmin(c.owner_id, b.hidden ? 2 : 0);
    } else throw new ApiError(400, 'BAD_REQUEST', { field: 'kind' });
    return json({ ok: true });
  },
});
