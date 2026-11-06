// Группы и семьи по ключу (без аккаунта и без персональных данных).
// Ключ взрослого приходит в заголовке X-Space-Key; в базе только его sha256. Код для детей — 6 знаков.
import { ApiError } from './http.js';
import { generateCode, generateKey, normalizeKey } from './codes.js';
import { isUniqueViolation } from './db.js';
import { sha256Hex } from './crypto.js';
import { guardFailures, recordFailure } from './auth.js';

export const SPACE_TYPES = ['group', 'family'];
export const MAX_SPACE_CHILDREN = { group: 40, family: 10 };
export const NEW_SPACES_PER_DAY = 3;      // с одного IP
export const KEY_FAILS = 10;              // неудачных вводов ключа с одного IP за окно
export const KEY_FAIL_WINDOW = 900;

export const keyHash = (normalizedKey) => sha256Hex(`space-key:${normalizedKey}`);

// Создание: ключ и код генерируются на сервере; ключ возвращается один раз и нигде не хранится.
export async function createSpace(ctx, type, name) {
  for (let i = 0; i < 8; i++) {
    const key = generateKey();
    const joinCode = generateCode(6);
    try {
      const id = await ctx.db.createSpace({ type, name, joinCode, keyHash: await keyHash(normalizeKey(key)), now: ctx.now });
      return { id, key, join_code: joinCode };
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  throw new Error('space creation failed');
}

export async function requireSpace(ctx) {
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
  auls_done: c.auls_done | 0, stars: c.stars | 0, last_seen_at: c.last_seen_at || null, last_place: c.last_place || null,
});
