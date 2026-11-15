// Сессии, права доступа, ограничение частоты.
import { ApiError, SESSION_COOKIE, SESSION_TTL, getCookie, sessionCookie } from './http.js';
import { newToken, sha256Hex } from './crypto.js';

export async function startSession(ctx, userId) {
  const token = newToken();
  await ctx.db.createSession(userId, await sha256Hex(token), ctx.now + SESSION_TTL, ctx.now);
  return sessionCookie(token);
}

export async function currentUser(ctx) {
  const token = getCookie(ctx.request, SESSION_COOKIE);
  if (!token) return null;
  return (await ctx.db.getUserBySession(await sha256Hex(token), ctx.now)) || null;
}

export async function requireUser(ctx) {
  const user = await currentUser(ctx);
  if (!user) throw new ApiError(401, 'UNAUTHORIZED');
  ctx.user = user;
  return user;
}

export async function requireTeacher(ctx) {
  const user = await requireUser(ctx);
  if (user.role !== 'teacher') throw new ApiError(403, 'TEACHER_ONLY');
  return user;
}

// NO_PASSWORD — у вошедших через Google пароля нет (такой хеш не проходит проверку)
export const NO_PASSWORD = '!';
export const publicUser = (u) => ({
  id: u.id, email: u.email, role: u.self_learner ? 'self' : u.role, lang: u.lang, consent_version: u.consent_version, created_at: u.created_at,
  name: u.name || null, google: !!u.google_sub, has_password: u.password_hash !== NO_PASSWORD,
});

// Чужого ребёнка не отличаем от несуществующего (404), чтобы нельзя было перебирать id.
export async function loadChild(ctx, user, childId, { write = false } = {}) {
  const child = typeof childId === 'string' ? await ctx.db.getChild(childId) : null;
  const isOwner = child && child.owner_id === user.id;
  const isGroupTeacher = child && child.group_teacher_id === user.id;
  if (!child || !(isOwner || (isGroupTeacher && !write))) throw new ApiError(404, 'NOT_FOUND');
  return child;
}

export const publicChild = (c, userId) => ({
  id: c.id, nickname: c.nickname, avatar: c.avatar, group_id: c.group_id, created_at: c.created_at,
  owned: c.owner_id === userId,
});

// Ограничение частоты. Ключи хешируются: сырых email и IP в базе нет.
// Если задан секрет RATE_SALT (Cloudflare → Settings → Variables → Secret), он подмешивается в хеш:
// без секрета по хешу нельзя перебором восстановить IP-адрес.
const rateKey = (ctx, scope, value) => sha256Hex(`${(ctx.env && ctx.env.RATE_SALT) || ''}${scope}:${value}`);

export async function limit(ctx, scope, value, max, windowSec) {
  const key = await rateKey(ctx, scope, value);
  const { count, reset_at } = await ctx.db.hitRate(key, windowSec, ctx.now);
  if (count > max) throw new ApiError(429, 'RATE_LIMITED', { retry_after: Math.max(1, reset_at - ctx.now) });
  return key;
}

// Проверка «не заблокирован ли уже» без увеличения счётчика и отдельная запись неудачной попытки:
// после max неудач блокируется даже верный ключ или код.
export async function guardFailures(ctx, scope, value, max) {
  const key = await rateKey(ctx, scope, value);
  const { count, reset_at } = await ctx.db.peekRate(key, ctx.now);
  if (count >= max) throw new ApiError(429, 'RATE_LIMITED', { retry_after: Math.max(1, reset_at - ctx.now) });
}
export async function recordFailure(ctx, scope, value, windowSec) {
  await ctx.db.hitRate(await rateKey(ctx, scope, value), windowSec, ctx.now);
}

// Изредка чистим просроченные записи и группы/семьи без входов 60 дней (дёшево и без отдельного cron).
export async function maybePurge(ctx) {
  if (Math.random() < 0.1) {
    await ctx.db.purgeExpired(ctx.now);
    await ctx.db.purgeInactiveSpaces(ctx.now);
  }
}
