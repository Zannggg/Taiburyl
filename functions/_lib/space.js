// Группы и семьи по ключу (без аккаунта и без персональных данных).
// Ключ взрослого приходит в заголовке X-Space-Key; в базе только его sha256. Код для детей — 6 знаков.
import { ApiError } from './http.js';
import { generateCode, generateKey, normalizeKey } from './codes.js';
import { isUniqueViolation } from './db.js';
import { sha256Hex } from './crypto.js';
import { guardFailures, recordFailure, requireUser } from './auth.js';

export const SPACE_TYPES = ['group', 'family'];
export const TRACKS = ['tales', 'puzzles'];   // начинающие (карта и сказки) / играющие (тренажёр задач)
// Темы тренажёра (теги Lichess) — те же, что в scripts/build_puzzles.js и trainer.js
export const PUZZLE_THEMES = ['mateIn1', 'mateIn2', 'mateIn3', 'backRankMate', 'fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck',
  'hangingPiece', 'defensiveMove', 'pawnEndgame', 'rookEndgame'];   /* тема «Дебют» убрана (P4): дебюты — отдельный раздел */
export const HW_COUNTS = [5, 10, 15];
export const MAX_ACTIVE_HOMEWORK = 5;
export const MAX_HOMEWORK_DAYS = 90;
export const PUZZLE_ID_RE = /^[A-Za-z0-9]{1,16}$/;
export const MAX_SPACE_CHILDREN = { group: 40, family: 10 };
export const NEW_SPACES_PER_DAY = 3;      // с одного IP
export const KEY_FAILS = 10;              // неудачных вводов ключа с одного IP за окно
export const KEY_FAIL_WINDOW = 900;

export const keyHash = (normalizedKey) => sha256Hex(`space-key:${normalizedKey}`);

// Создание: ключ и код генерируются на сервере; ключ возвращается один раз и нигде не хранится.
export async function createSpace(ctx, type, name, track = 'tales') {
  for (let i = 0; i < 8; i++) {
    const key = generateKey();
    const joinCode = generateCode(6);
    try {
      const id = await ctx.db.createSpace({ type, name, joinCode, keyHash: await keyHash(normalizeKey(key)), now: ctx.now, track });
      return { id, key, join_code: joinCode };
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  throw new Error('space creation failed');
}

export async function requireSpace(ctx) {
  // Группа, привязанная к аккаунту учителя: вместо ключа — сессия и X-Space-Id
  const sid = ctx.request.headers.get('x-space-id');
  if (sid && !ctx.request.headers.get('x-space-key')) {
    const user = await requireUser(ctx);
    const g = await ctx.db.getGroup(String(sid).slice(0, 64));
    if (!g || g.teacher_id !== user.id) throw new ApiError(404, 'NOT_FOUND');
    await ctx.db.touchSpace(g.id, ctx.now);
    ctx.space = g;
    return g;
  }
  const key = normalizeKey(ctx.request.headers.get('x-space-key') || '');
  await guardFailures(ctx, 'space-key-fail', ctx.ip, KEY_FAILS);
  const space = key ? await ctx.db.getSpaceByKeyHash(await keyHash(key)) : null;
  if (!space) {
    await recordFailure(ctx, 'space-key-fail', ctx.ip, KEY_FAIL_WINDOW);
    throw new ApiError(404, 'KEY_INVALID');
  }
  await ctx.db.touchSpace(space.id, ctx.now);
  ctx.space = space;
  return space;
}

export const publicSpace = (s) => ({
  id: s.id, type: s.type, name: s.name, join_code: s.join_code, created_at: s.created_at, last_active_at: s.last_active_at,
  track: s.track || 'tales',
});

export async function regenerateSpaceCode(ctx, id) {
  for (let i = 0; i < 8; i++) {
    const code = generateCode(6);
    try {
      await ctx.db.setGroupCode(id, code);
      return code;
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  throw new Error('join code generation failed');
}

export const publicSpaceChild = (c) => ({
  id: c.id, nickname: c.nickname, avatar: c.avatar, created_at: c.created_at,
  auls_done: c.auls_done | 0, stars: c.stars | 0, last_seen_at: c.last_seen_at || null,
});

// Домашнее задание для ребёнка: тема, уровень, id задач, срок (без статистики)
export const publicHomework = (h) => ({
  id: h.id, theme: h.theme, level: h.level, puzzle_ids: JSON.parse(h.puzzle_ids || '[]'), due_at: h.due_at, created_at: h.created_at,
});

// Задания, которые видит устройство ребёнка: текущие и прошедшие не дольше 7 дней назад
export async function childHomework(ctx, group) {
  if ((group.track || 'tales') !== 'puzzles') return [];
  return (await ctx.db.listHomework(group.id, 15)).filter((h) => h.due_at >= ctx.now - 7 * 86400).map(publicHomework);
}
