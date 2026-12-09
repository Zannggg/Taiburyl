// /api/admin/events/<id> — PUT { title, starts, ends, mode } (время Алматы), DELETE — удалить вместе с участниками и партиями.
// GET → полный лидерборд события со скрытыми строками (для кнопки «Жасыру / Скрыть»).
import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { requireAdmin } from '../../../_lib/subs.js';
import { hypeOn } from '../../../_lib/hypewho.js';
import { adminEvent, parseEvent } from './index.js';

async function load(ctx) {
  await requireAdmin(ctx); await hypeOn(ctx);
  const e = await ctx.db.getEvent(String(ctx.params.id || '').slice(0, 64));
  if (!e) throw new ApiError(404, 'NOT_FOUND');
  return e;
}

export const onRequest = route({
  async GET(ctx) {
    const e = await load(ctx);
    const rows = await ctx.db.eventBoard(e.id, 500, true);
    return json({ event: adminEvent(e), board: rows.map((r, i) => ({ rank: i + 1, id: r.player_id, nick: r.nick, score: r.score, runs: r.runs, hidden: !!r.hidden })) });
  },
  async PUT(ctx) {
    const e = await load(ctx);
    const x = parseEvent(await readJson(ctx.request));
    await ctx.db.updateEvent(e.id, x);
    return json({ event: adminEvent({ ...e, ...x }) });
  },
  async DELETE(ctx) {
    const e = await load(ctx);
    await ctx.db.deleteEvent(e.id);
    return json({ ok: true });
  },
});
