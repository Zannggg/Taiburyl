// Имя ребёнка (политика v7): проверка имени и согласие родителя / законного представителя.
// Готовый ник из списка — не имя, согласие для него не нужно. Для настоящего имени нужен факт согласия взрослого:
// один раз на аккаунт (или на прежний кабинет по ключу) — флажок «Ата-ананың / заңды өкілдің келісімі бар» в запросе (name_consent: true).
import { ApiError } from './http.js';
import { childName } from './validate.js';

export const NAME_POLICY = '2026-12-v7';   // = CONSENT_VERSION в auth.js и версия privacy.html

// чей это кабинет: группа учителя или семья, привязанная к аккаунту, — взрослый; кабинет по ключу без аккаунта — сам кабинет
export const spaceSubject = (space) => (space.teacher_id ? { userId: space.teacher_id } : { groupId: space.id });

// → имя для сохранения. current — нынешнее имя ребёнка (при переименовании)
export async function checkChildName(ctx, body, subject, current) {
  const r = childName(body.nickname, current);
  if (r.stock) return r.name;
  if (!(await ctx.db.namesReady())) throw new ApiError(400, 'INVALID_NICKNAME', { field: 'nickname' });   // до миграции 0011 — только ники
  if (await ctx.db.hasNameConsent(subject)) return r.name;
  if (body.name_consent !== true) throw new ApiError(400, 'NAME_CONSENT_REQUIRED', { field: 'name_consent' });
  await ctx.db.addNameConsent(subject, NAME_POLICY, ctx.now);
  return r.name;
}

// есть ли уже согласие (кабинет показывает флажок только до первого имени)
export async function hasConsent(ctx, subject) {
  return (await ctx.db.namesReady()) ? !!(await ctx.db.hasNameConsent(subject)) : false;
}
