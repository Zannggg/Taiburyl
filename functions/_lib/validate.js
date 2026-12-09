// Константы и проверка входных данных. Список аватаров расширяется добавлением id в AVATARS.
import { ApiError } from './http.js';
import { isBadName } from './hype.js';

export const AVATARS = ['tulpar', 'samuryk', 'burkit', 'at', 'tura', 'uazir', 'pil', 'patsha'];
export const ROLES = ['parent', 'teacher'];
// роли при регистрации и смене роли; 'self' — взрослый учится сам (в базе role = 'parent' + self_learner = 1, миграция 0007)
export const REG_ROLES = ['parent', 'teacher', 'self'];
export const LANGS = ['kk', 'ru'];
export const PLANS = ['family_month', 'family_lifetime', 'center_month'];
export const PLAN_SECONDS = { family_month: 30 * 86400, center_month: 30 * 86400, family_lifetime: null };

export const MAX_CHILDREN = { parent: 10, teacher: 40 };
export const MAX_GROUPS_PER_TEACHER = 30;
export const MAX_PROGRESS_BATCH = 500;
export const MAX_PROGRESS_PER_CHILD = 6000; // уроки и сказки + до ~3000 задач тренажёра
export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 128; // верхняя граница, чтобы не отдавать CPU на гигантские пароли

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_RE = /^[A-Za-z0-9_.:-]{1,64}$/;

export function email(v) {
  const e = typeof v === 'string' ? v.trim().toLowerCase() : '';
  if (!e || e.length > 254 || !EMAIL_RE.test(e)) throw new ApiError(400, 'INVALID_EMAIL', { field: 'email' });
  return e;
}

export function password(v, field = 'password') {
  if (typeof v !== 'string' || v.length < MIN_PASSWORD) throw new ApiError(400, 'WEAK_PASSWORD', { field, min: MIN_PASSWORD });
  if (v.length > MAX_PASSWORD) throw new ApiError(400, 'PASSWORD_TOO_LONG', { field, max: MAX_PASSWORD });
  return v;
}

// Для проверки уже существующего пароля: без требований к длине, только тип и верхняя граница.
export function passwordInput(v, field = 'password') {
  if (typeof v !== 'string' || !v || v.length > MAX_PASSWORD) throw new ApiError(400, 'BAD_CREDENTIALS', { field });
  return v;
}

export function oneOf(v, list, code, field) {
  if (typeof v !== 'string' || !list.includes(v)) throw new ApiError(400, code, { field });
  return v;
}

// Ник ребёнка — только из этого списка (тот же список в nicks.js на сайте; проверяет tests/nicks.test.js).
// Если ник уже есть в семье или группе, к нему добавляется номер 2–99: «Барыс 2».
export const NICKS = ['Тұлпар', 'Қыран', 'Сұңқар', 'Бүркіт', 'Барыс', 'Арлан', 'Бөрі', 'Түлкі', 'Құлан', 'Арқар', 'Елік', 'Аққу', 'Тарлан', 'Жұлдыз', 'Шолпан', 'Темірқазық', 'Алтай', 'Ертіс', 'Самал', 'Боран'];
const NICK_RE = /^(.+?)(?: ([2-9]|[1-9][0-9]))?$/;
// Новый или изменённый ник. current — нынешний ник ребёнка: прежние ники (до v2) остаются, пока их не меняют.
export function childNickname(v, current) {
  const n = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '';
  if (current !== undefined && n === current) return n;
  const m = NICK_RE.exec(n);
  if (!m || !NICKS.includes(m[1])) throw new ApiError(400, 'INVALID_NICKNAME', { field: 'nickname' });
  return n;
}

// Имя ребёнка (v7): «Әли» или «Әли Б.» — 1–20 символов: буквы (кириллица с казахскими, латиница), пробел, точка, дефис.
// Готовые ники из списка («Барыс 2») тоже подходят. Мат и оскорбления — тем же списком, что ники Жылдам (hype.isBadName).
// → { name, stock }: stock — ник из списка (не имя; согласие родителя для него не нужно). current — нынешнее имя: без изменений проходит как есть.
const NAME_RE = /^[\p{Script=Cyrillic}\p{Script=Latin}](?:[\p{Script=Cyrillic}\p{Script=Latin} .-]*[\p{Script=Cyrillic}\p{Script=Latin}.])?$/u;
export const isStockNick = (n) => { const m = NICK_RE.exec(n); return !!(m && NICKS.includes(m[1])); };
export function childName(v, current) {
  const n = typeof v === 'string' ? v.normalize('NFC').trim().replace(/\s+/g, ' ') : '';
  if (current !== undefined && n === current) return { name: n, stock: true, same: true };
  if (isStockNick(n)) return { name: n, stock: true };
  const len = [...n].length;
  if (len < 1 || len > 20 || !NAME_RE.test(n) || /[.-]{2}|[ ][.-]|-[ ]/.test(n)) throw new ApiError(400, 'INVALID_NAME', { field: 'nickname' });
  if (isBadName(n)) throw new ApiError(400, 'BAD_NAME', { field: 'nickname' });
  return { name: n, stock: false };
}

export function nickname(v) {
  const n = typeof v === 'string' ? v.trim() : '';
  if (n.length < 1 || n.length > 20) throw new ApiError(400, 'INVALID_NICKNAME', { field: 'nickname' });
  return n;
}

export function groupName(v) {
  const n = typeof v === 'string' ? v.trim() : '';
  if (n.length < 1 || n.length > 40) throw new ApiError(400, 'INVALID_GROUP_NAME', { field: 'name' });
  return n;
}

export function id(v, field) {
  if (typeof v !== 'string' || !ID_RE.test(v)) throw new ApiError(400, 'BAD_REQUEST', { field });
  return v;
}

export function progressItems(v) {
  if (!Array.isArray(v) || v.length === 0 || v.length > MAX_PROGRESS_BATCH) {
    throw new ApiError(400, 'BAD_REQUEST', { field: 'items', max: MAX_PROGRESS_BATCH });
  }
  return v.map((it) => {
    if (!it || typeof it !== 'object') throw new ApiError(400, 'BAD_REQUEST', { field: 'items' });
    const stars = it.stars === undefined || it.stars === null ? 0 : it.stars;
    if (!Number.isInteger(stars) || stars < 0 || stars > 3) throw new ApiError(400, 'BAD_REQUEST', { field: 'stars' });
    return {
      aul_id: id(it.aul_id, 'aul_id'),
      task_id: id(it.task_id, 'task_id'),
      status: oneOf(it.status, ['started', 'solved'], 'BAD_REQUEST', 'status'),
      stars,
      tumar_id: it.tumar_id === undefined || it.tumar_id === null ? null : id(it.tumar_id, 'tumar_id'),
    };
  });
}
