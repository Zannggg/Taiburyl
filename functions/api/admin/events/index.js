// /api/admin/events — челленджи /c/<slug> (только ADMIN_USER_IDS).
// GET → список (новые первыми) с числом участников и партий. POST { slug, title, starts: 'YYYY-MM-DDTHH:MM', ends, mode } — время Алматы.
import { ApiError, json, readJson, route } from '../../../_lib/http.js';
import { newId } from '../../../_lib/crypto.js';
import { requireAdmin } from '../../../_lib/subs.js';
import { parseSlug } from '../../../_lib/hype.js';
import { hypeOn } from '../../../_lib/hypewho.js';

// «2026-12-14T10:00» по Алматы → unix
export function almatyLocal(v, field) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(v || ''));
  const t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 1000 - 5 * 3600 : NaN;
  if (!Number.isFinite(t)) throw new ApiError(400, 'INVALID_DATE', { field });
  return t;
}
export function parseEvent(b) {
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  if (title.length < 1 || title.length > 60) throw new ApiError(400, 'BAD_REQUEST', { field: 'title' });
  const starts_at = almatyLocal(b.starts, 'starts'), ends_at = almatyLocal(b.ends, 'ends');
  if (ends_at <= starts_at || ends_at - starts_at > 90 * 86400) throw new ApiError(400, 'INVALID_DATE', { field: 'ends' });
  const mode = b.mode === 5 ? 5 : 3;
  return { title, starts_at, ends_at, mode };
}
export const adminEvent = (e) => ({ id: e.id, slug: e.slug, title: e.title, starts_at: e.starts_at, ends_at: e.ends_at, mode: e.mode,
  players: e.players | 0, runs: e.runs | 0, created_at: e.created_at });

export const onRequest = route({
  async GET(ctx) {
    await requireAdmin(ctx); await hypeOn(ctx);
    return json({ events: (await ctx.db.listEvents()).map(adminEvent) });
  },
  async POST(ctx) {
    await requireAdmin(ctx); await hypeOn(ctx);
    const b = await readJson(ctx.request);
    const e = { id: newId(), slug: parseSlug(b.slug), ...parseEvent(b), created_at: ctx.now };
    if (await ctx.db.getEventBySlug(e.slug)) throw new ApiError(409, 'SLUG_TAKEN', { field: 'slug' });
    await ctx.db.createEvent(e);
    return json({ event: adminEvent(e) }, 201);
  },
});
