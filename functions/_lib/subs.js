// Подписки и админка (v2, A3–A4).
// activateSubscription() — ЕДИНСТВЕННАЯ точка включения тарифа. Сейчас её вызывает админка (/api/admin/subscriptions),
// позже — webhook платёжного сервиса (created_by = 'webhook:<сервис>'). Больше нигде подписки не создаются.
// Paywall: пока переменная окружения PAYWALL_ENABLED не равна "true", все фичи открыты всем (идут пилоты школ).
import PLANS_CFG from '../../plans.json';
import { ApiError } from './http.js';
import { requireUser } from './auth.js';
import { newId } from './crypto.js';

export const PLAN_IDS = PLANS_CFG.plans.map((p) => p.id);
export const planCfg = (id) => PLANS_CFG.plans.find((p) => p.id === id) || null;
export const paywallOn = (env) => String((env && env.PAYWALL_ENABLED) || '').toLowerCase() === 'true';
export const DAY = 86400;
export const ALMATY = 5 * 3600;   // UTC+5, для границ суток и месяца в отчётах
export const REMIND_DAYS = 3;     // плашка в кабинете за 3 дня до конца

// Фичи аккаунта: при выключенном paywall — все; иначе — фичи активного тарифа (бесплатный уровень = пустой список + лимиты free).
export function entitlements(env, sub) {
  const all = PLANS_CFG.features.slice();
  if (!paywallOn(env)) return { paywall: false, plan: sub ? sub.plan : null, features: all, limits: null };
  const cfg = sub ? planCfg(sub.plan) : null;
  return { paywall: true, plan: sub ? sub.plan : null, features: cfg ? cfg.features.slice() : [], limits: cfg ? null : { ...PLANS_CFG.free.limits } };
}

// Публичный вид подписки для /api/auth/me: тариф, конец, сколько дней осталось, нужна ли плашка.
export function publicSub(sub, last, now) {
  if (sub) {
    const days = Math.max(0, Math.ceil((sub.ends_at - now) / DAY));
    return { plan: sub.plan, status: 'active', ends_at: sub.ends_at, days_left: days, remind: days <= REMIND_DAYS };
  }
  // мягкий переход: тариф закончился не больше 30 дней назад — показываем один спокойный текст, данные на месте
  if (last && last.ends_at <= now && now - last.ends_at <= 30 * DAY) return { plan: last.plan, status: 'expired', ends_at: last.ends_at, days_left: 0, remind: false };
  return null;
}

// Проверка входных данных и включение тарифа. Возвращает созданную запись.
export async function activateSubscription(ctx, { accountId, plan, endsAt, startsAt, amountKzt, note, createdBy }) {
  if (!(await ctx.db.subsReady())) throw new ApiError(503, 'NOT_AVAILABLE');   // миграция 0008 ещё не применена
  if (!PLAN_IDS.includes(plan)) throw new ApiError(400, 'INVALID_PLAN', { field: 'plan' });
  const user = await ctx.db.getUserById(accountId);
  if (!user) throw new ApiError(404, 'NOT_FOUND', { field: 'account_id' });
  const starts = Number.isInteger(startsAt) ? startsAt : ctx.now;
  if (!Number.isInteger(endsAt) || endsAt <= starts || endsAt > starts + 3 * 366 * DAY) throw new ApiError(400, 'INVALID_DATE', { field: 'ends_at' });
  if (!Number.isInteger(amountKzt) || amountKzt < 0 || amountKzt > 10000000) throw new ApiError(400, 'INVALID_AMOUNT', { field: 'amount_kzt' });
  const n = note == null ? null : String(note).trim().slice(0, 300) || null;
  const by = String(createdBy || '').slice(0, 254);
  if (!by) throw new ApiError(400, 'BAD_REQUEST', { field: 'created_by' });
  const id = newId();
  await ctx.db.insertSubscription({ id, accountId, plan, startsAt: starts, endsAt, amountKzt, note: n, createdBy: by, now: ctx.now });
  return ctx.db.getSubscription(id);
}

// Доступ к админке: вошедший взрослый, id аккаунта которого есть в переменной ADMIN_USER_IDS (через запятую).
// Email прав не даёт (ADMIN_EMAILS больше не читается): email можно занять, id — нет.
// Остальным — 404: существование админки не раскрываем.
export const adminIds = (env) => String((env && env.ADMIN_USER_IDS) || '').split(',').map((e) => e.trim()).filter(Boolean);
export async function requireAdmin(ctx) {
  const user = await requireUser(ctx).catch(() => null);
  if (!user || !user.id || !adminIds(ctx.env).includes(String(user.id))) throw new ApiError(404, 'NOT_FOUND');
  return user;
}

// «YYYY-MM-DD» (конец дня по Алматы) → unix-секунды
export function endOfDayAlmaty(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) throw new ApiError(400, 'INVALID_DATE', { field: 'ends_at' });
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], 23, 59, 59) / 1000 - ALMATY;
  if (!Number.isFinite(t)) throw new ApiError(400, 'INVALID_DATE', { field: 'ends_at' });
  return t;
}
export const almatyDay = (t) => Math.floor((t + ALMATY) / DAY);              // номер суток по Алматы
export const almatyDayStart = (t) => almatyDay(t) * DAY - ALMATY;            // начало суток по Алматы, unix
export function almatyMonthStart(t) {
  const d = new Date((t + ALMATY) * 1000);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000 - ALMATY;
}
export const almatyDate = (day) => new Date(day * DAY * 1000).toISOString().slice(0, 10);
