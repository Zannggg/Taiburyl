// Сессии, права доступа, ограничение частоты.
import { ApiError, SESSION_COOKIE, SESSION_TTL, getCookie, sessionCookie } from './http.js';
import { newToken, sha256Hex } from './crypto.js';
import { normalizeKey } from './codes.js';
import { INACTIVE_DAYS } from './validate.js';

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

export const publicUser = (u) => ({
  id: u.id, email: u.email, role: u.role, lang: u.lang, consent_version: u.consent_version, created_at: u.created_at,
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
// Если задан секрет RATE_SALT (Cloudflare → Settings → Variables and Secrets), хеш считается с ним,
// и по базе нельзя перебором восстановить IP-адрес.
export async function limit(ctx, scope, value, max, windowSec) {
  const key = await sha256Hex(`${(ctx.env && ctx.env.RATE_SALT) || ''}${scope}:${value}`);
  const { count, reset_at } = await ctx.db.hitRate(key, windowSec, ctx.now);
  if (count > max) throw new ApiError(429, 'RATE_LIMITED', { retry_after: Math.max(1, reset_at - ctx.now) });
  return key;
}

// Изредка чистим просроченные записи (дёшево и без отдельного cron).
export async function maybePurge(ctx, force = false) {
  if (force || Math.random() < 0.02) {
    await ctx.db.purgeExpired(ctx.now);
    await ctx.db.purgeInactiveSpaces(ctx.now, INACTIVE_DAYS);
  }
}

// Группа/семья по ключу: заголовок X-Tb-Key. Неверные ключи считаются по IP (10 за 10 минут), верные не ограничиваются.
export async function requireSpace(ctx) {
  const core = normalizeKey(ctx.request.headers.get('x-tb-key') || '');
  const space = core ? await ctx.db.getSpaceByKeyHash(await sha256Hex(`key:${core}`)) : null;
  if (!space) {
    await limit(ctx, 'key-fail', ctx.ip, 10, 600);
    throw new ApiError(401, 'KEY_INVALID');
  }
  await ctx.db.touchGroup(space.id, ctx.now);
  ctx.space = space;
  return space;
}

export const keyHash = async (core) => sha256Hex(`key:${core}`);
