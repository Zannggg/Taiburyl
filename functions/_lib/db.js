// ЕДИНСТВЕННОЕ место с SQL. Эндпоинты работают только через методы этого файла.
// При переезде с D1 на PocketBase/Postgres переписывается только этот модуль.
// Диалект: обычный SQL; специфика D1 ограничена API prepare/bind/batch (см. docs/MIGRATION.md).
import { newId } from './crypto.js';

export const TABLES = ['users', 'sessions', 'groups', 'children', 'progress', 'access_codes', 'rate_limits', 'group_tokens', 'class_auls', 'class_stars'];

export const isUniqueViolation = (err) => /UNIQUE constraint failed|SQLITE_CONSTRAINT/i.test(String((err && err.message) || ''));


// Каскадное удаление групп/семей по ключу: список SQL-строк для подзапроса «какие группы» (where — условие по groups).
const spaceCascade = (where) => {
  const ids = `SELECT id FROM groups WHERE ${where}`;
  const kids = `SELECT id FROM children WHERE group_id IN (${ids})`;
  return [
    `DELETE FROM progress WHERE child_id IN (${kids})`,
    `DELETE FROM class_stars WHERE child_id IN (${kids})`,
    `DELETE FROM class_auls WHERE group_id IN (${ids})`,
    `DELETE FROM group_tokens WHERE group_id IN (${ids})`,
    `DELETE FROM children WHERE group_id IN (${ids})`,
    `DELETE FROM groups WHERE ${where}`,
  ];
};
const sqlLit = (v) => {
  if (!/^[A-Za-z0-9_.:-]+$/.test(String(v))) throw new Error('unsafe literal');
  return `'${v}'`;
};

// SQL для ручного администрирования в D1 Console (скрипт scripts/space_admin.js только печатает эти строки).
export const adminSql = {
  newKey: (joinCode, keyHash) =>
    [`UPDATE groups SET key_hash = ${sqlLit(keyHash)} WHERE join_code = ${sqlLit(joinCode)} AND key_hash IS NOT NULL;`],
  newCode: (oldCode, newCode) => [
    `DELETE FROM group_tokens WHERE group_id IN (SELECT id FROM groups WHERE join_code = ${sqlLit(oldCode)});`,
    `UPDATE groups SET join_code = ${sqlLit(newCode)} WHERE join_code = ${sqlLit(oldCode)};`,
  ],
  deleteSpace: (joinCode) => spaceCascade(`join_code = ${sqlLit(joinCode)} AND key_hash IS NOT NULL`).map((x) => `${x};`),
  stats: () => [
    `SELECT type, COUNT(*) AS total,
  SUM(last_active_at >= CAST(strftime('%s','now') AS INTEGER) - 7 * 86400) AS active_7d,
  SUM(last_active_at >= CAST(strftime('%s','now') AS INTEGER) - 30 * 86400) AS active_30d
FROM groups WHERE key_hash IS NOT NULL GROUP BY type;`,
    `SELECT COUNT(*) AS children FROM children WHERE group_id IN (SELECT id FROM groups WHERE key_hash IS NOT NULL);`,
  ],
};

export function createDb(d1) {
  const q = (sql, ...args) => d1.prepare(sql).bind(...args);
  const one = (sql, ...args) => q(sql, ...args).first();
  const all = async (sql, ...args) => (await q(sql, ...args).all()).results || [];
  const run = async (sql, ...args) => (await q(sql, ...args).run()).meta.changes;

  return {
    // ---------- users ----------
    async createUser(u) {
      const id = newId();
      await run(
        `INSERT INTO users (id, email, password_hash, role, lang, consent_at, consent_version, adult_confirmed, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        id, u.email, u.password_hash, u.role, u.lang, u.now, u.consent_version, u.now,
      );
      return id;
    },
    getUserByEmail: (email) => one('SELECT * FROM users WHERE email = ?', email),
    getUserById: (id) => one('SELECT * FROM users WHERE id = ?', id),
    setPasswordHash: (userId, hash) => run('UPDATE users SET password_hash = ? WHERE id = ?', hash, userId),

    // Полное удаление: дети, прогресс, группы (оставшиеся в них дети отвязываются), сессии. Одна транзакция.
    async deleteUserCascade(userId) {
      await d1.batch([
        q('DELETE FROM progress WHERE child_id IN (SELECT id FROM children WHERE owner_id = ?)', userId),
        q('DELETE FROM group_tokens WHERE group_id IN (SELECT id FROM groups WHERE teacher_id = ?)', userId),
        q('UPDATE children SET group_id = NULL WHERE group_id IN (SELECT id FROM groups WHERE teacher_id = ?)', userId),
        q('DELETE FROM children WHERE owner_id = ?', userId),
        q('DELETE FROM groups WHERE teacher_id = ?', userId),
        q('DELETE FROM sessions WHERE user_id = ?', userId),
        // код остаётся «сгоревшим» (redeemed_at), но связь с человеком удаляется
        q('UPDATE access_codes SET redeemed_by = NULL WHERE redeemed_by = ?', userId),
        q('DELETE FROM users WHERE id = ?', userId),
      ]);
    },

    // ---------- sessions ----------
    async createSession(userId, tokenHash, expiresAt, now) {
      await run('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
        newId(), userId, tokenHash, expiresAt, now);
    },
    getUserBySession: (tokenHash, now) => one(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`,
      tokenHash, now),
    deleteSession: (tokenHash) => run('DELETE FROM sessions WHERE token_hash = ?', tokenHash),
    deleteUserSessionsExcept: (userId, keepTokenHash) =>
      run('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', userId, keepTokenHash),

    // ---------- groups ----------
    async createGroup(teacherId, name, joinCode, now) {
      const id = newId();
      await run('INSERT INTO groups (id, teacher_id, name, join_code, created_at, last_active_at) VALUES (?, ?, ?, ?, ?, ?)',
        id, teacherId, name, joinCode, now, now);
      return id;
    },
    getGroup: (id) => one('SELECT * FROM groups WHERE id = ?', id),
    getGroupByCode: (code) => one('SELECT * FROM groups WHERE join_code = ?', code),
    countGroups: async (teacherId) => (await one('SELECT COUNT(*) AS n FROM groups WHERE teacher_id = ?', teacherId)).n,
    listGroups: (teacherId) => all(
      `SELECT g.id, g.name, g.join_code, g.created_at,
              (SELECT COUNT(*) FROM children c WHERE c.group_id = g.id) AS children_count
       FROM groups g WHERE g.teacher_id = ? ORDER BY g.created_at, g.id`, teacherId),
    updateGroupName: (id, name) => run('UPDATE groups SET name = ? WHERE id = ?', name, id),
    async setGroupCode(id, joinCode) {
      await run('UPDATE groups SET join_code = ? WHERE id = ?', joinCode, id);
      // старые токены остаются до истечения срока; код сменился, новые входы по старому коду невозможны
    },
    async deleteGroup(id) {
      await d1.batch([
        q('DELETE FROM group_tokens WHERE group_id = ?', id),
        q('UPDATE children SET group_id = NULL WHERE group_id = ?', id),
        q('DELETE FROM groups WHERE id = ?', id),
      ]);
    },

    // ---------- children ----------
    countChildren: async (ownerId) => (await one('SELECT COUNT(*) AS n FROM children WHERE owner_id = ?', ownerId)).n,
    async createChild(ownerId, nickname, avatar, groupId, now) {
      const id = newId();
      await run('INSERT INTO children (id, owner_id, nickname, avatar, group_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        id, ownerId, nickname, avatar, groupId, now);
      return id;
    },
    // Ребёнок + владелец группы (для проверки прав преподавателя)
    getChild: (id) => one(
      `SELECT c.id, c.owner_id, c.nickname, c.avatar, c.group_id, c.created_at, g.teacher_id AS group_teacher_id
       FROM children c LEFT JOIN groups g ON g.id = c.group_id WHERE c.id = ?`, id),
    // Свои дети + дети своих групп
    listChildrenVisible: (userId) => all(
      `SELECT c.id, c.owner_id, c.nickname, c.avatar, c.group_id, c.created_at, g.teacher_id AS group_teacher_id
       FROM children c LEFT JOIN groups g ON g.id = c.group_id
       WHERE c.owner_id = ?1 OR g.teacher_id = ?1 ORDER BY c.created_at, c.id`, userId),
    listChildrenOfGroup: (groupId) => all(
      'SELECT id, nickname, avatar FROM children WHERE group_id = ? ORDER BY nickname, id', groupId),
    updateChild: (id, nickname, avatar, groupId) =>
      run('UPDATE children SET nickname = ?, avatar = ?, group_id = ? WHERE id = ?', nickname, avatar, groupId, id),
    async deleteChild(id) {
      await d1.batch([q('DELETE FROM progress WHERE child_id = ?', id), q('DELETE FROM children WHERE id = ?', id)]);
    },

    // ---------- progress ----------
    listProgress: (childIds) => childIds.length === 0 ? [] : all(
      `SELECT child_id, aul_id, task_id, status, stars, tumar_id, updated_at FROM progress
       WHERE child_id IN (${childIds.map(() => '?').join(',')}) ORDER BY child_id, aul_id, task_id`, ...childIds),
    // Слияние: solved не откатывается в started, звёзды — максимум, tumar_id не затирается null'ом.
    // → { saved, total }
    async upsertProgress(childId, items, now, maxRows) {
      const existing = new Map((await all(
        'SELECT aul_id, task_id, status, stars, tumar_id FROM progress WHERE child_id = ?', childId,
      )).map((r) => [`${r.aul_id}\u0000${r.task_id}`, r]));
      const merged = new Map();
      for (const it of items) {
        const key = `${it.aul_id}\u0000${it.task_id}`;
        const prev = merged.get(key) || existing.get(key);
        merged.set(key, {
          aul_id: it.aul_id, task_id: it.task_id,
          status: prev && prev.status === 'solved' ? 'solved' : it.status,
          stars: Math.max(prev ? prev.stars : 0, it.stars),
          tumar_id: it.tumar_id || (prev && prev.tumar_id) || null,
        });
      }
      const fresh = [...merged.keys()].filter((k) => !existing.has(k)).length;
      if (existing.size + fresh > maxRows) return null;
      const stmts = [...merged.values()].map((r) => q(
        `INSERT INTO progress (id, child_id, aul_id, task_id, status, stars, tumar_id, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (child_id, aul_id, task_id) DO UPDATE SET
           status = excluded.status, stars = excluded.stars, tumar_id = excluded.tumar_id, updated_at = excluded.updated_at`,
        newId(), childId, r.aul_id, r.task_id, r.status, r.stars, r.tumar_id, now));
      for (let i = 0; i < stmts.length; i += 100) await d1.batch(stmts.slice(i, i + 100));
      return { saved: stmts.length, total: existing.size + fresh };
    },

    // ---------- access codes ----------
    getAccessCode: (code) => one('SELECT * FROM access_codes WHERE code = ?', code),
    // Атомарно: активирует код, только если он ещё не использован. → true/false
    async redeemAccessCode(code, userId, expiresAt, now) {
      const changes = await run(
        'UPDATE access_codes SET redeemed_by = ?, redeemed_at = ?, expires_at = ? WHERE code = ? AND redeemed_at IS NULL',
        userId, now, expiresAt, code);
      return changes === 1;
    },
    listActivePlans: (userId, now) => all(
      `SELECT plan, expires_at FROM access_codes
       WHERE redeemed_by = ? AND (expires_at IS NULL OR expires_at > ?) ORDER BY redeemed_at`, userId, now),

    // ---------- group tokens ----------
    async createGroupToken(groupId, tokenHash, expiresAt, now) {
      await run('INSERT INTO group_tokens (id, group_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
        newId(), groupId, tokenHash, expiresAt, now);
    },
    getGroupToken: (tokenHash, now) => one(
      'SELECT group_id, expires_at FROM group_tokens WHERE token_hash = ? AND expires_at > ?', tokenHash, now),

    // ---------- rate limits ----------
    // Увеличивает счётчик окна и возвращает { count, reset_at }. Одно атомарное выражение.
    async hitRate(key, windowSec, now) {
      return one(
        `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, 1, ?2)
         ON CONFLICT (key) DO UPDATE SET
           count = CASE WHEN rate_limits.reset_at <= ?3 THEN 1 ELSE rate_limits.count + 1 END,
           reset_at = CASE WHEN rate_limits.reset_at <= ?3 THEN ?2 ELSE rate_limits.reset_at END
         RETURNING count, reset_at`, key, now + windowSec, now);
    },
    clearRate: (key) => run('DELETE FROM rate_limits WHERE key = ?', key),


    // ---------- группы и семьи по ключу ----------
    async createSpace(type, name, joinCode, keyHash, now) {
      const id = newId();
      await run(
        `INSERT INTO groups (id, type, teacher_id, name, join_code, key_hash, created_at, last_active_at)
         VALUES (?, ?, NULL, ?, ?, ?, ?, ?)`, id, type, name, joinCode, keyHash, now, now);
      return id;
    },
    getSpaceByKeyHash: (keyHash) => one('SELECT * FROM groups WHERE key_hash = ?', keyHash),
    // Не чаще раза в час: отметка «был вход» для автоудаления неактивных
    touchGroup: (id, now) => run('UPDATE groups SET last_active_at = ? WHERE id = ? AND last_active_at < ?', now, id, now - 3600),
    countGroupChildren: async (groupId) => (await one('SELECT COUNT(*) AS n FROM children WHERE group_id = ?', groupId)).n,
    listSpaceChildren: (groupId) => all(
      `SELECT c.id, c.nickname, c.avatar, c.created_at, c.last_seen_at,
         (SELECT COUNT(*) FROM progress p WHERE p.child_id = c.id AND p.status = 'solved'
            AND p.task_id = 'lesson' AND p.aul_id LIKE 'chess.%') AS auls_done,
         (SELECT COALESCE(SUM(s.stars), 0) FROM class_stars s WHERE s.child_id = c.id) AS class_stars
       FROM children c WHERE c.group_id = ? ORDER BY c.created_at, c.id`, groupId),
    async createSpaceChild(groupId, nickname, avatar, now) {
      const id = newId();
      await run('INSERT INTO children (id, owner_id, nickname, avatar, group_id, created_at) VALUES (?, NULL, ?, ?, ?, ?)',
        id, nickname, avatar, groupId, now);
      return id;
    },
    updateSpaceChild: (groupId, id, nickname, avatar) =>
      run('UPDATE children SET nickname = ?, avatar = ? WHERE id = ? AND group_id = ?', nickname, avatar, id, groupId),
    touchChild: (id, now) => run('UPDATE children SET last_seen_at = ? WHERE id = ?', now, id),
    async deleteSpace(id) {
      await d1.batch(spaceCascade('id = ?1 AND key_hash IS NOT NULL').map((x) => q(x, id)));
    },
    listClassAuls: async (groupId) => (await all('SELECT aul_id FROM class_auls WHERE group_id = ? ORDER BY completed_at', groupId)).map((r) => r.aul_id),
    completeClassAul: (groupId, aulId, now) =>
      run('INSERT OR IGNORE INTO class_auls (group_id, aul_id, completed_at) VALUES (?, ?, ?)', groupId, aulId, now),
    addClassStar: (childId, aulId) => run(
      `INSERT INTO class_stars (child_id, aul_id, stars) VALUES (?, ?, 1)
       ON CONFLICT (child_id, aul_id) DO UPDATE SET stars = MIN(50, stars + 1)`, childId, aulId),

    // ---------- обслуживание ----------
    async purgeExpired(now) {
      await d1.batch([
        q('DELETE FROM sessions WHERE expires_at <= ?', now),
        q('DELETE FROM group_tokens WHERE expires_at <= ?', now),
        q('DELETE FROM rate_limits WHERE reset_at <= ?', now),
      ]);
    },
    // Группы и семьи по ключу без единого входа дольше days дней удаляются целиком.
    async purgeInactiveSpaces(now, days) {
      const cutoff = now - days * 86400;
      await d1.batch(spaceCascade('key_hash IS NOT NULL AND last_active_at < ?1').map((x) => q(x, cutoff)));
    },
  };
}
