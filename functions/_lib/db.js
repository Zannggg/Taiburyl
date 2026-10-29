// ЕДИНСТВЕННОЕ место с SQL. Эндпоинты работают только через методы этого файла.
// При переезде с D1 на PocketBase/Postgres переписывается только этот модуль.
// Диалект: обычный SQL; специфика D1 ограничена API prepare/bind/batch (см. docs/MIGRATION.md).
import { newId } from './crypto.js';

export const TABLES = ['users', 'sessions', 'groups', 'children', 'progress', 'access_codes', 'rate_limits', 'group_tokens'];

export const isUniqueViolation = (err) => /UNIQUE constraint failed|SQLITE_CONSTRAINT/i.test(String((err && err.message) || ''));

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
      await run('INSERT INTO groups (id, teacher_id, name, join_code, created_at) VALUES (?, ?, ?, ?, ?)',
        id, teacherId, name, joinCode, now);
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

    // ---------- обслуживание ----------
    async purgeExpired(now) {
      await d1.batch([
        q('DELETE FROM sessions WHERE expires_at <= ?', now),
        q('DELETE FROM group_tokens WHERE expires_at <= ?', now),
        q('DELETE FROM rate_limits WHERE reset_at <= ?', now),
      ]);
    },
  };
}
