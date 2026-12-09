// ЕДИНСТВЕННОЕ место с SQL. Эндпоинты работают только через методы этого файла.
// При переезде с D1 на PocketBase/Postgres переписывается только этот модуль.
// Диалект: обычный SQL; специфика D1 ограничена API prepare/bind/batch (см. docs/MIGRATION.md).
import { newId } from './crypto.js';

export const TABLES = ['users', 'sessions', 'groups', 'children', 'progress', 'access_codes', 'rate_limits', 'group_tokens', 'class_aul', 'class_stars', 'homework', 'puzzle_attempts', 'assessments', 'plans', 'subscriptions', 'src_stats',
  'player_stats', 'rating_points', 'events', 'event_players', 'rush_runs', 'daily_solves', 'metric_days', 'name_consents'];

// Группы и семьи без активности столько секунд удаляются автоматически (60 дней).
export const SPACE_TTL = 60 * 86400;
// Повтор добавления ребёнка с тем же ником в течение стольких секунд считается тем же запросом (двойное нажатие, повтор сети).
export const CHILD_DEDUP_SEC = 20;

export const isUniqueViolation = (err) => /UNIQUE constraint failed|SQLITE_CONSTRAINT/i.test(String((err && err.message) || ''));

// кэш проверки схемы 0007 (на изолят); true не перепроверяется, false — раз в минуту
const SELF = { ok: null, at: 0 };
const SUBS = { ok: null, at: 0 };   // то же для миграции 0008 (подписки)
const HYPE = { ok: null, at: 0 };
const NAMES = { ok: null, at: 0 };   // то же для миграции 0011 (согласие на имя ребёнка)   // то же для миграции 0010 («Жылдам», рейтинг, лидерборды)

// Таблица счётчиков источников (миграция 0009). Если миграцию ещё не применили, /api/src создаёт её сам — тем же SQL.
export const SRC_TABLE_SQL = `CREATE TABLE IF NOT EXISTS src_stats (
  day    TEXT NOT NULL CHECK (length(day) = 10),
  src    TEXT NOT NULL CHECK (length(src) BETWEEN 1 AND 32),
  opens  INTEGER NOT NULL DEFAULT 0,
  solves INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, src)
)`;
const noTable = (err) => /no such table/i.test(String((err && err.message) || ''));

export function createDb(d1) {
  const q = (sql, ...args) => d1.prepare(sql).bind(...args);
  const one = (sql, ...args) => q(sql, ...args).first();
  const all = async (sql, ...args) => (await q(sql, ...args).all()).results || [];
  const run = async (sql, ...args) => (await q(sql, ...args).run()).meta.changes;

  return {
    // ---------- users ----------
    // u.self — роль «для себя» (миграция 0007): в базе role = 'parent', self_learner = 1, плюс скрытый «свой профиль»
    async createUser(u) {
      const id = newId();
      if (u.self) {
        await d1.batch([
          q(`INSERT INTO users (id, email, password_hash, role, lang, consent_at, consent_version, adult_confirmed, created_at, name, google_sub, self_learner)
             VALUES (?, ?, ?, 'parent', ?, ?, ?, 1, ?, ?, ?, 1)`,
            id, u.email, u.password_hash, u.lang, u.now, u.consent_version, u.now, u.name || null, u.google_sub || null),
          q(`INSERT INTO children (id, owner_id, nickname, avatar, group_id, created_at, is_self) VALUES (?, ?, 'self', 'tulpar', NULL, ?, 1)`, newId(), id, u.now),
        ]);
        return id;
      }
      await run(
        `INSERT INTO users (id, email, password_hash, role, lang, consent_at, consent_version, adult_confirmed, created_at, name, google_sub)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        id, u.email, u.password_hash, u.role, u.lang, u.now, u.consent_version, u.now, u.name || null, u.google_sub || null,
      );
      return id;
    },
    // Миграция 0007 применена? До неё запросы не трогают self_learner / is_self, а роль «для себя» недоступна
    async selfReady() {
      const now = Date.now();
      if (SELF.ok === true || (SELF.ok === false && now - SELF.at < 60000)) return SELF.ok;
      const r = await one(`SELECT (SELECT COUNT(*) FROM pragma_table_info('users') WHERE name = 'self_learner')
        + (SELECT COUNT(*) FROM pragma_table_info('children') WHERE name = 'is_self') AS n`);
      SELF.ok = r.n === 2; SELF.at = now;
      return SELF.ok;
    },
    // ---------- подписки (миграция 0008) ----------
    async subsReady() {
      const now = Date.now();
      if (SUBS.ok === true || (SUBS.ok === false && now - SUBS.at < 60000)) return SUBS.ok;
      const r = await one("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('plans', 'subscriptions')");
      SUBS.ok = r.n === 2; SUBS.at = now;
      return SUBS.ok;
    },
    insertSubscription: (x) => run(
      `INSERT INTO subscriptions (id, account_id, plan, status, starts_at, ends_at, amount_kzt, note, created_by, created_at)
       VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?, ?)`,
      x.id, x.accountId, x.plan, x.startsAt, x.endsAt, x.amountKzt, x.note, x.createdBy, x.now),
    getSubscription: (id) => one('SELECT * FROM subscriptions WHERE id = ?', id),
    // действующая: не отменена, начало прошло, конец впереди; при нескольких — с самым поздним концом
    activeSubscription: (userId, now) => one(
      `SELECT * FROM subscriptions WHERE account_id = ? AND status = 'active' AND starts_at <= ? AND ends_at > ? ORDER BY ends_at DESC LIMIT 1`, userId, now, now),
    lastSubscription: (userId) => one(`SELECT * FROM subscriptions WHERE account_id = ? AND status = 'active' ORDER BY ends_at DESC LIMIT 1`, userId),
    cancelSubscription: (id) => run(`UPDATE subscriptions SET status = 'cancelled' WHERE id = ?`, id),
    // поиск аккаунта по началу email (для админки), до 20 строк
    searchUsersByEmail: (prefix) => all(
      `SELECT id, email, role, created_at FROM users WHERE email LIKE ? ESCAPE '\\' ORDER BY email LIMIT 20`,
      String(prefix).replace(/[\\%_]/g, (c) => '\\' + c) + '%'),
    listSubscriptions: (from, to) => all(
      `SELECT s.*, u.email FROM subscriptions s JOIN users u ON u.id = s.account_id
       WHERE s.status = 'active' AND s.ends_at > ? AND s.starts_at <= ? ORDER BY s.ends_at ASC LIMIT 500`, from, to),
    subsOfUser: (userId) => all('SELECT * FROM subscriptions WHERE account_id = ? ORDER BY created_at DESC LIMIT 50', userId),
    founderUsed: async (price) => (await one(`SELECT COUNT(DISTINCT account_id) AS n FROM subscriptions WHERE plan = 'personal' AND amount_kzt = ?`, price)).n,
    // ---------- статистика (/api/admin/stats) ----------
    // ---------- источники рекламы (src_stats) ----------
    // +1 к счётчику field ('opens' | 'solves') метки src за сутки day. Новая метка заводится, только пока за сутки их меньше cap.
    async srcHit(day, src, field, cap) {
      if (field !== 'opens' && field !== 'solves') throw new Error('bad field');
      const hit = async () => {
        if (await run(`UPDATE src_stats SET ${field} = ${field} + 1 WHERE day = ? AND src = ?`, day, src)) return true;
        return !!(await run(`INSERT OR IGNORE INTO src_stats (day, src, opens, solves)
          SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM src_stats WHERE day = ?) < ?`,
          day, src, field === 'opens' ? 1 : 0, field === 'solves' ? 1 : 0, day, cap));
      };
      try { return await hit(); } catch (err) {
        if (!noTable(err)) throw err;
        await d1.prepare(SRC_TABLE_SQL).run();
        return hit();
      }
    },
    // строки за сутки с fromDay (YYYY-MM-DD) включительно; без таблицы — пусто
    async srcRows(fromDay) {
      try { return await all('SELECT day, src, opens, solves FROM src_stats WHERE day >= ? ORDER BY day DESC, opens DESC, src', fromDay); }
      catch (err) { if (noTable(err)) return []; throw err; }
    },
    async statsRaw(t) {
      const self = await this.selfReady(), subs = await this.subsReady();
      const kind = self ? `CASE WHEN self_learner = 1 THEN 'self' ELSE role END` : 'role';
      const regs = await all(`SELECT ${kind} AS kind, created_at FROM users WHERE created_at >= ?`, t.d30);
      const active = async (from) => (await one(
        `SELECT COUNT(*) AS n FROM (SELECT child_id FROM puzzle_attempts WHERE solved = 1 AND updated_at >= ?
          UNION SELECT child_id FROM progress WHERE status = 'solved' AND aul_id LIKE 'pz.%' AND updated_at >= ?)`, from, from)).n;
      const cnt = async (sql, ...a) => (await one(sql, ...a)).n;
      const solved = async (from) => cnt(`SELECT COUNT(*) AS n FROM progress WHERE status = 'solved' AND aul_id LIKE 'pz.%' AND updated_at >= ?`, from);
      const out = {
        regs,
        active: { today: await active(t.today), d7: await active(t.d7) },
        solved: { today: await solved(t.today), d7: await solved(t.d7), d30: await solved(t.d30) },
        tests: { today: await cnt('SELECT COUNT(*) AS n FROM assessments WHERE created_at >= ?', t.today), d7: await cnt('SELECT COUNT(*) AS n FROM assessments WHERE created_at >= ?', t.d7),
          d30: await cnt('SELECT COUNT(*) AS n FROM assessments WHERE created_at >= ?', t.d30) },
        groups: { active7: await cnt(`SELECT COUNT(*) AS n FROM groups WHERE COALESCE(type, 'group') = 'group' AND last_active_at >= ?`, t.d7),
          total: await cnt(`SELECT COUNT(*) AS n FROM groups WHERE COALESCE(type, 'group') = 'group'`) },
        homework: { d7: await cnt('SELECT COUNT(*) AS n FROM homework WHERE created_at >= ?', t.d7), d30: await cnt('SELECT COUNT(*) AS n FROM homework WHERE created_at >= ?', t.d30),
          total: await cnt('SELECT COUNT(*) AS n FROM homework') },
        subs: null,
      };
      if (subs) out.subs = {
        active: await cnt(`SELECT COUNT(DISTINCT account_id) AS n FROM subscriptions WHERE status = 'active' AND starts_at <= ? AND ends_at > ?`, t.now, t.now),
        expiring7: await cnt(`SELECT COUNT(DISTINCT account_id) AS n FROM subscriptions WHERE status = 'active' AND ends_at > ? AND ends_at <= ?`, t.now, t.now + 7 * 86400),
        month_kzt: (await one(`SELECT COALESCE(SUM(amount_kzt), 0) AS n FROM subscriptions WHERE status = 'active' AND created_at >= ?`, t.month)).n,
      };
      return out;
    },
    getSelfChildId: async (userId) => ((await one('SELECT id FROM children WHERE owner_id = ? AND is_self = 1', userId)) || {}).id || null,
    async ensureSelfChild(userId, now) {
      const id = await this.getSelfChildId(userId);
      if (id) return id;
      const nid = newId();
      await run(`INSERT INTO children (id, owner_id, nickname, avatar, group_id, created_at, is_self) VALUES (?, ?, 'self', 'tulpar', NULL, ?, 1)`, nid, userId, now);
      return nid;
    },
    setUserRole: (id, role, self) => run('UPDATE users SET role = ?, self_learner = ? WHERE id = ?', role, self ? 1 : 0, id),
    setUserRole0: (id, role) => run('UPDATE users SET role = ? WHERE id = ?', role, id),   // до миграции 0007
    listAssessmentsOf: (childId) => all(
      'SELECT rating, solved, total, themes, created_at FROM assessments WHERE child_id = ? ORDER BY created_at DESC, id DESC', childId),
    themeStatsOf: (childId) => all(
      `SELECT theme, COUNT(*) AS n, SUM(CASE WHEN solved = 1 AND errors = 0 THEN 1 ELSE 0 END) AS clean
       FROM puzzle_attempts WHERE child_id = ? GROUP BY theme`, childId),
    getUserByGoogleSub: (sub) => one('SELECT * FROM users WHERE google_sub = ?', sub),
    setUserGoogle: (id, sub, name) => run('UPDATE users SET google_sub = ?, name = COALESCE(?, name) WHERE id = ?', sub, name || null, id),
    getUserByEmail: (email) => one('SELECT * FROM users WHERE email = ?', email),
    getUserById: (id) => one('SELECT * FROM users WHERE id = ?', id),
    setConsent: (id, version, now) => run('UPDATE users SET consent_version = ?, consent_at = ? WHERE id = ?', version, now, id),
    setPasswordHash: (userId, hash) => run('UPDATE users SET password_hash = ? WHERE id = ?', hash, userId),

    // Полное удаление: дети, прогресс, группы (оставшиеся в них дети отвязываются), сессии. Одна транзакция.
    async deleteUserCascade(userId) {
      await d1.batch([
        // группы по ключу, привязанные к аккаунту, не удаляются: отвязываются и дальше работают по ключу
        q('UPDATE groups SET teacher_id = NULL WHERE teacher_id = ? AND key_hash IS NOT NULL', userId),
        q('DELETE FROM progress WHERE child_id IN (SELECT id FROM children WHERE owner_id = ?)', userId),
        q('DELETE FROM puzzle_attempts WHERE child_id IN (SELECT id FROM children WHERE owner_id = ?)', userId),
        q('DELETE FROM assessments WHERE child_id IN (SELECT id FROM children WHERE owner_id = ?)', userId),
        q('DELETE FROM homework WHERE group_id IN (SELECT id FROM groups WHERE teacher_id = ?)', userId),
        // дети групп аккаунта без родителя-владельца (добавлены в кабинете группы, P5) удаляются вместе с группой:
        // отвязать их нельзя (ребёнок без группы и без владельца запрещён схемой)
        ...['progress', 'puzzle_attempts', 'assessments', 'class_stars'].map((t) => q(`DELETE FROM ${t} WHERE child_id IN (SELECT id FROM children WHERE owner_id IS NULL AND group_id IN (SELECT id FROM groups WHERE teacher_id = ?))`, userId)),
        q('DELETE FROM class_stars WHERE group_id IN (SELECT id FROM groups WHERE teacher_id = ?)', userId),
        q('DELETE FROM class_aul WHERE group_id IN (SELECT id FROM groups WHERE teacher_id = ?)', userId),
        q('DELETE FROM children WHERE owner_id IS NULL AND group_id IN (SELECT id FROM groups WHERE teacher_id = ?)', userId),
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
      await run('INSERT INTO groups (id, type, teacher_id, name, join_code, created_at, last_active_at) VALUES (?, \'group\', ?, ?, ?, ?, ?)',
        id, teacherId, name, joinCode, now, now);
      return id;
    },
    getGroup: (id) => one('SELECT * FROM groups WHERE id = ?', id),
    getGroupByCode: (code) => one('SELECT * FROM groups WHERE join_code = ?', code),
    countGroups: async (teacherId) => (await one('SELECT COUNT(*) AS n FROM groups WHERE teacher_id = ?', teacherId)).n,
    listGroups: (teacherId) => all(
      `SELECT g.id, g.name, g.join_code, g.created_at, g.type, g.track, (g.key_hash IS NOT NULL) AS by_key,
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
        q('DELETE FROM homework WHERE group_id = ?', id),
        q('DELETE FROM class_stars WHERE group_id = ?', id),
        q('DELETE FROM class_aul WHERE group_id = ?', id),
        // дети, добавленные в кабинете группы (без родителя-владельца), удаляются вместе с группой — с именем и прогрессом;
        // дети родителей только выходят из группы
        ...['progress', 'puzzle_attempts', 'assessments'].map((t) => q(`DELETE FROM ${t} WHERE child_id IN (SELECT id FROM children WHERE owner_id IS NULL AND group_id = ?)`, id)),
        q('DELETE FROM children WHERE owner_id IS NULL AND group_id = ?', id),
        q('UPDATE children SET group_id = NULL WHERE group_id = ?', id),
        q('DELETE FROM groups WHERE id = ?', id),
      ]);
    },

    // ---------- children ----------
    // «свой профиль» (is_self) не ребёнок: не считается в лимите и не показывается в списках
    async countChildren(ownerId) {
      const self = await this.selfReady();
      return (await one(`SELECT COUNT(*) AS n FROM children WHERE owner_id = ?${self ? ' AND is_self = 0' : ''}`, ownerId)).n;
    },
    // Идемпотентно: повтор того же запроса (тот же ник у того же владельца за последние CHILD_DEDUP_SEC) не создаёт
    // второго ребёнка, а возвращает первого. Проверка и вставка — один оператор, гонки между запросами нет.
    async createChild(ownerId, nickname, avatar, groupId, now) {
      const id = newId();
      const changed = await run(
        `INSERT INTO children (id, owner_id, nickname, avatar, group_id, created_at)
         SELECT ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM children WHERE owner_id = ? AND nickname = ? AND created_at >= ?)`,
        id, ownerId, nickname, avatar, groupId, now, ownerId, nickname, now - CHILD_DEDUP_SEC);
      if (changed) return id;
      return (await one('SELECT id FROM children WHERE owner_id = ? AND nickname = ? ORDER BY created_at DESC LIMIT 1', ownerId, nickname)).id;
    },
    // Ребёнок + владелец группы (для проверки прав преподавателя)
    getChild: (id) => one(
      `SELECT c.id, c.owner_id, c.nickname, c.avatar, c.group_id, c.created_at, g.teacher_id AS group_teacher_id
       FROM children c LEFT JOIN groups g ON g.id = c.group_id WHERE c.id = ?`, id),
    // Свои дети + дети своих групп
    async listChildrenVisible(userId) {
      const self = await this.selfReady();
      return all(
        `SELECT c.id, c.owner_id, c.nickname, c.avatar, c.group_id, c.created_at, g.teacher_id AS group_teacher_id
         FROM children c LEFT JOIN groups g ON g.id = c.group_id
         WHERE (c.owner_id = ?1 OR g.teacher_id = ?1)${self ? ' AND c.is_self = 0' : ''} ORDER BY c.created_at, c.id`, userId);
    },
    listChildrenOfGroup: (groupId) => all(
      'SELECT id, nickname, avatar FROM children WHERE group_id = ? ORDER BY nickname, id', groupId),
    updateChild: (id, nickname, avatar, groupId) =>
      run('UPDATE children SET nickname = ?, avatar = ?, group_id = ? WHERE id = ?', nickname, avatar, groupId, id),
    async deleteChild(id) {
      await d1.batch([q('DELETE FROM progress WHERE child_id = ?', id), q('DELETE FROM puzzle_attempts WHERE child_id = ?', id),
        q('DELETE FROM assessments WHERE child_id = ?', id), q('DELETE FROM children WHERE id = ?', id)]);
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

    // ---------- группы и семьи по ключу (без аккаунта) ----------
    // key_hash — sha256 ключа; teacher_id остаётся NULL. plan/plan_expires_at — задел под подписку, пока NULL.
    async createSpace({ type, name, joinCode, keyHash, now, track = 'tales' }) {
      const id = newId();
      await run(
        `INSERT INTO groups (id, type, teacher_id, name, join_code, key_hash, created_at, last_active_at, track)
         VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?)`, id, type, name, joinCode, keyHash, now, now, track);
      return id;
    },
    getSpaceByKeyHash: (keyHash) => one('SELECT * FROM groups WHERE key_hash = ?', keyHash),
    touchSpace: (id, now) => run('UPDATE groups SET last_active_at = ? WHERE id = ?', now, id),
    setSpaceKeyHash: (id, keyHash) => run('UPDATE groups SET key_hash = ? WHERE id = ?', keyHash, id),
    countSpaceChildren: async (groupId) => (await one('SELECT COUNT(*) AS n FROM children WHERE group_id = ?', groupId)).n,
    async createSpaceChild(groupId, nickname, avatar, now) {
      const id = newId();
      const changed = await run(
        `INSERT INTO children (id, owner_id, nickname, avatar, group_id, created_at)
         SELECT ?, NULL, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM children WHERE group_id = ? AND nickname = ? AND created_at >= ?)`,
        id, nickname, avatar, groupId, now, groupId, nickname, now - CHILD_DEDUP_SEC);
      if (changed) return id;
      return (await one('SELECT id FROM children WHERE group_id = ? AND nickname = ? ORDER BY created_at DESC LIMIT 1', groupId, nickname)).id;
    },
    // Дети группы/семьи с краткой сводкой: сколько аулов пройдено, звёзды из режима класса, последний вход и где занимался.
    listSpaceChildren: (groupId) => all(
      `SELECT c.id, c.nickname, c.avatar, c.created_at, c.last_seen_at,
              (SELECT COUNT(*) FROM progress p WHERE p.child_id = c.id AND p.task_id = 'lesson'
                 AND p.status = 'solved' AND p.aul_id LIKE 'chess.%') AS auls_done,
              (SELECT COUNT(*) FROM class_stars s WHERE s.child_id = c.id) AS stars
       FROM children c WHERE c.group_id = ? ORDER BY c.created_at, c.rowid`, groupId),
    getSpaceChild: (groupId, childId) => one('SELECT * FROM children WHERE id = ? AND group_id = ?', childId, groupId),
    renameSpaceChild: (id, nickname, avatar) => run('UPDATE children SET nickname = ?, avatar = ? WHERE id = ?', nickname, avatar, id),
    async markChildSeen(childId, now) {
      await run('UPDATE children SET last_seen_at = ? WHERE id = ?', now, childId);
    },
    // Полное удаление группы/семьи со всеми детьми и прогрессом. Одна транзакция.
    async deleteSpace(id) {
      await d1.batch([
        q('DELETE FROM progress WHERE child_id IN (SELECT id FROM children WHERE group_id = ?)', id),
        q('DELETE FROM puzzle_attempts WHERE child_id IN (SELECT id FROM children WHERE group_id = ?)', id),
        q('DELETE FROM assessments WHERE child_id IN (SELECT id FROM children WHERE group_id = ?)', id),
        q('DELETE FROM homework WHERE group_id = ?', id),
        q('DELETE FROM class_stars WHERE group_id = ?', id),
        q('DELETE FROM class_aul WHERE group_id = ?', id),
        q('DELETE FROM group_tokens WHERE group_id = ?', id),
        q('DELETE FROM children WHERE group_id = ?', id),
        q('DELETE FROM groups WHERE id = ?', id),
      ]);
    },
    // Автоудаление: группы и семьи по ключу, в которые не входили дольше ttl. → сколько удалено
    async purgeInactiveSpaces(now, ttl = SPACE_TTL) {
      const ids = (await all('SELECT id FROM groups WHERE teacher_id IS NULL AND last_active_at < ? LIMIT 50', now - ttl)).map((r) => r.id);
      for (const id of ids) await this.deleteSpace(id);
      return ids.length;
    },
    // Режим класса
    listClassAuls: (groupId) => all('SELECT aul_id, done_at FROM class_aul WHERE group_id = ? ORDER BY done_at, aul_id', groupId),
    markClassAul: (groupId, aulId, now) => run(
      'INSERT INTO class_aul (group_id, aul_id, done_at) VALUES (?, ?, ?) ON CONFLICT (group_id, aul_id) DO NOTHING', groupId, aulId, now),
    countClassStars: async (childId, aulId) => (await one(
      'SELECT COUNT(*) AS n FROM class_stars WHERE child_id = ? AND aul_id = ?', childId, aulId)).n,
    async addClassStar(groupId, childId, aulId, now) {
      await run('INSERT INTO class_stars (id, group_id, child_id, aul_id, created_at) VALUES (?, ?, ?, ?, ?)', newId(), groupId, childId, aulId, now);
    },

    // ---------- трек группы, домашние задания, попытки задач (миграция 0004) ----------
    linkGroup: (id, userId) => run('UPDATE groups SET teacher_id = ? WHERE id = ?', userId, id),
    setGroupTrack: (id, track) => run('UPDATE groups SET track = ? WHERE id = ?', track, id),
    async createHomework({ groupId, theme, level, puzzleIds, dueAt, now }) {
      const id = newId();
      await run('INSERT INTO homework (id, group_id, theme, level, puzzle_ids, due_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        id, groupId, theme, level, JSON.stringify(puzzleIds), dueAt, now);
      return id;
    },
    countActiveHomework: async (groupId, now) => (await one('SELECT COUNT(*) AS n FROM homework WHERE group_id = ? AND due_at >= ?', groupId, now)).n,
    // последние задания группы: сначала текущие (ближайший срок), потом прошедшие
    listHomework: (groupId, limitN = 30) => all(
      'SELECT id, theme, level, puzzle_ids, due_at, created_at FROM homework WHERE group_id = ? ORDER BY due_at DESC, created_at DESC LIMIT ?', groupId, limitN),
    getHomework: (groupId, id) => one('SELECT * FROM homework WHERE id = ? AND group_id = ?', id, groupId),
    deleteHomework: (id) => run('DELETE FROM homework WHERE id = ?', id),
    // итог по заданию для каждого ребёнка группы: решено, ошибки, подсказки (по задачам задания)
    homeworkStats: (groupId, puzzleIdsJson) => all(
      `SELECT a.child_id, SUM(a.solved) AS solved, SUM(a.errors) AS errors, SUM(a.hints) AS hints, COUNT(*) AS touched
       FROM puzzle_attempts a JOIN children c ON c.id = a.child_id
       WHERE c.group_id = ? AND a.puzzle_id IN (SELECT value FROM json_each(?))
       GROUP BY a.child_id`, groupId, puzzleIdsJson),
    // точность по темам для всей группы: задачи, решённые без ошибок, из всех, над которыми работали
    themeStats: (groupId) => all(
      `SELECT a.theme, COUNT(*) AS n, SUM(CASE WHEN a.solved = 1 AND a.errors = 0 THEN 1 ELSE 0 END) AS clean
       FROM puzzle_attempts a JOIN children c ON c.id = a.child_id WHERE c.group_id = ? GROUP BY a.theme`, groupId),
    // Попытка: после первого решения строка не меняется; до решения ошибки и подсказки копятся.
    async addAttempt(childId, a, now) {
      await run(
        `INSERT INTO puzzle_attempts (child_id, puzzle_id, theme, level, solved, errors, hints, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (child_id, puzzle_id) DO UPDATE SET
           errors = CASE WHEN puzzle_attempts.solved = 1 THEN puzzle_attempts.errors ELSE MIN(99, puzzle_attempts.errors + excluded.errors) END,
           hints = CASE WHEN puzzle_attempts.solved = 1 THEN puzzle_attempts.hints ELSE MIN(99, puzzle_attempts.hints + excluded.hints) END,
           updated_at = CASE WHEN puzzle_attempts.solved = 1 THEN puzzle_attempts.updated_at ELSE excluded.updated_at END,
           solved = MAX(puzzle_attempts.solved, excluded.solved)`,
        childId, a.puzzle_id, a.theme, a.level, a.solved, a.errors, a.hints, now);
    },
    // Отчёты теста «Талдау»: храним 20 последних на ребёнка
    async addAssessment(childId, a, now) {
      await d1.batch([
        q('INSERT INTO assessments (child_id, rating, solved, total, themes, created_at) VALUES (?, ?, ?, ?, ?, ?)', childId, a.rating, a.solved, a.total, a.themes, now),
        q('DELETE FROM assessments WHERE child_id = ? AND id NOT IN (SELECT id FROM assessments WHERE child_id = ? ORDER BY created_at DESC, id DESC LIMIT 20)', childId, childId),
      ]);
    },
    listAssessments: (groupId) => all(
      `SELECT a.child_id, a.rating, a.solved, a.total, a.themes, a.created_at FROM assessments a JOIN children c ON c.id = a.child_id
       WHERE c.group_id = ? ORDER BY a.child_id, a.created_at DESC, a.id DESC`, groupId),
    // точность по темам для каждого ребёнка группы (для «двух самых слабых тем»)
    childThemeStats: (groupId) => all(
      `SELECT a.child_id, a.theme, COUNT(*) AS n, SUM(CASE WHEN a.solved = 1 AND a.errors = 0 THEN 1 ELSE 0 END) AS clean
       FROM puzzle_attempts a JOIN children c ON c.id = a.child_id WHERE c.group_id = ? GROUP BY a.child_id, a.theme`, groupId),
    countAttempts: async (childId) => (await one('SELECT COUNT(*) AS n FROM puzzle_attempts WHERE child_id = ?', childId)).n,

    // ---------- group tokens ----------
    async createGroupToken(groupId, tokenHash, expiresAt, now, place = null) {
      await run('INSERT INTO group_tokens (id, group_id, token_hash, place, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        newId(), groupId, tokenHash, place, expiresAt, now);
    },
    getGroupToken: (tokenHash, now) => one(
      'SELECT group_id, expires_at FROM group_tokens WHERE token_hash = ? AND expires_at > ?', tokenHash, now),
    deleteGroupToken: (tokenHash) => run('DELETE FROM group_tokens WHERE token_hash = ?', tokenHash),

    // ---------- «Жылдам», рейтинг, серия, лидерборды, челленджи (миграция 0010) ----------
    // ---------- имена детей: согласие взрослого (миграция 0011) ----------
    async namesReady() {
      const now = Date.now();
      if (NAMES.ok === true || (NAMES.ok === false && now - NAMES.at < 60000)) return NAMES.ok;
      const r = await one(`SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'name_consents'`);
      NAMES.ok = r.n === 1; NAMES.at = now;
      return NAMES.ok;
    },
    hasNameConsent: ({ userId, groupId }) => (userId
      ? one('SELECT created_at FROM name_consents WHERE user_id = ?', userId)
      : one('SELECT created_at FROM name_consents WHERE group_id = ?', groupId)),
    addNameConsent: ({ userId, groupId }, version, now) => run(
      'INSERT INTO name_consents (id, user_id, group_id, policy_version, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING',
      newId(), userId || null, userId ? null : groupId, version, now),

    async hypeReady() {
      const now = Date.now();
      if (HYPE.ok === true || (HYPE.ok === false && now - HYPE.at < 60000)) return HYPE.ok;
      const r = await one(`SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name IN ('player_stats','rush_runs','events','event_players','daily_solves','metric_days','rating_points'))
        + (SELECT COUNT(*) FROM pragma_table_info('users') WHERE name IN ('nick','nick_key','lb_hidden')) AS n`);
      HYPE.ok = r.n === 10; HYPE.at = now;
      return HYPE.ok;
    },
    // игрок по id профиля: владелец, группа, «свой профиль» ли это, ник и скрытие владельца-взрослого
    hypePlayer: (childId) => one(
      `SELECT c.id, c.owner_id, c.group_id, c.nickname, c.avatar, c.is_self, u.nick, u.lb_hidden
       FROM children c LEFT JOIN users u ON u.id = c.owner_id WHERE c.id = ?`, childId),
    getStats: (childId) => one('SELECT * FROM player_stats WHERE child_id = ?', childId),
    async putStats(childId, s, now) {
      await run(
        `INSERT INTO player_stats (child_id, rating, rd, vol, rated_n, streak, streak_best, last_day, freeze_week, goal, day, day_count, rush3_best, rush5_best, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)
         ON CONFLICT (child_id) DO UPDATE SET rating = ?2, rd = ?3, vol = ?4, rated_n = ?5, streak = ?6, streak_best = MAX(streak_best, ?7), last_day = ?8,
           freeze_week = ?9, goal = ?10, day = ?11, day_count = ?12, rush3_best = MAX(rush3_best, ?13), rush5_best = MAX(rush5_best, ?14), updated_at = ?15`,
        childId, s.rating, s.rd, s.vol, s.rated_n, s.streak, s.streak_best, s.last_day, s.freeze_week, s.goal, s.day, s.day_count, s.rush3_best, s.rush5_best, now);
    },
    putRatingPoint: (childId, day, rating) => run(
      'INSERT INTO rating_points (child_id, day, rating) VALUES (?, ?, ?) ON CONFLICT (child_id, day) DO UPDATE SET rating = excluded.rating', childId, day, rating),
    ratingPoints: (childId, fromDay) => all('SELECT day, rating FROM rating_points WHERE child_id = ? AND day >= ? ORDER BY day', childId, fromDay),
    bumpRushBest: (childId, mode, score, now) => run(
      `INSERT INTO player_stats (child_id, rush3_best, rush5_best, updated_at) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT (child_id) DO UPDATE SET rush3_best = MAX(rush3_best, ?2), rush5_best = MAX(rush5_best, ?3), updated_at = ?4`,
      childId, mode === 3 ? score : 0, mode === 5 ? score : 0, now),

    // ники взрослых
    setUserNick: (userId, nick, key) => run('UPDATE users SET nick = ?, nick_key = ? WHERE id = ?', nick, key, userId),
    nickTaken: async (key, exceptUserId) => !!(await one('SELECT 1 AS x FROM users WHERE nick_key = ? AND id <> ?', key, exceptUserId || '')),
    setLbHidden: (userId, v) => run('UPDATE users SET lb_hidden = ? WHERE id = ? AND (lb_hidden < 2 OR ? = 2 OR ? = 0)', v, userId, v, v),
    setLbHiddenByAdmin: (userId, v) => run('UPDATE users SET lb_hidden = ? WHERE id = ?', v, userId),

    // партии
    createRun: (r) => run(
      `INSERT INTO rush_runs (id, child_id, player_id, event_id, device_hash, mode, seed, started_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      r.id, r.child_id || null, r.player_id || null, r.event_id || null, r.device_hash, r.mode, r.seed, r.started_at),
    getRun: (id) => one('SELECT * FROM rush_runs WHERE id = ?', id),
    finishRun: (id, x, now) => run(
      'UPDATE rush_runs SET finished_at = ?, score = ?, solved = ?, errors = ? WHERE id = ? AND finished_at IS NULL', now, x.score, x.solved, x.errors, id),
    countRunsSince: async (deviceHash, from) => (await one('SELECT COUNT(*) AS n FROM rush_runs WHERE device_hash = ? AND started_at >= ?', deviceHash, from)).n,

    // недельный общий лидерборд: только «свои профили» взрослых, не скрытые, лучший счёт за неделю
    weekBoard: (from, mode, limit) => all(
      `SELECT c.id AS child_id, u.nick AS nick, MAX(r.score) AS score
       FROM rush_runs r JOIN children c ON c.id = r.child_id JOIN users u ON u.id = c.owner_id
       WHERE r.started_at >= ? AND r.mode = ? AND r.finished_at IS NOT NULL AND r.event_id IS NULL
         AND c.is_self = 1 AND u.lb_hidden = 0 AND u.nick IS NOT NULL
       GROUP BY c.id ORDER BY score DESC, MIN(r.finished_at) ASC LIMIT ?`, from, mode, limit),
    // лидерборд группы или семьи: дети и «свои профили», привязанные к группе; ники детей — из списка ников (не имена)
    groupBoard: (groupId, from, mode) => all(
      `SELECT c.id AS child_id, c.nickname AS nick, c.avatar AS avatar, MAX(r.score) AS score
       FROM rush_runs r JOIN children c ON c.id = r.child_id
       WHERE c.group_id = ? AND r.started_at >= ? AND r.mode = ? AND r.finished_at IS NOT NULL AND r.event_id IS NULL
       GROUP BY c.id ORDER BY score DESC LIMIT 40`, groupId, from, mode),

    // челленджи
    createEvent: (e) => run('INSERT INTO events (id, slug, title, starts_at, ends_at, mode, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      e.id, e.slug, e.title, e.starts_at, e.ends_at, e.mode, e.created_at),
    updateEvent: (id, e) => run('UPDATE events SET title = ?, starts_at = ?, ends_at = ?, mode = ? WHERE id = ?', e.title, e.starts_at, e.ends_at, e.mode, id),
    deleteEvent: (id) => run('DELETE FROM events WHERE id = ?', id),
    getEventBySlug: (slug) => one('SELECT * FROM events WHERE slug = ?', slug),
    getEvent: (id) => one('SELECT * FROM events WHERE id = ?', id),
    listEvents: () => all(`SELECT e.*, (SELECT COUNT(*) FROM event_players p WHERE p.event_id = e.id) AS players,
      (SELECT COUNT(*) FROM rush_runs r WHERE r.event_id = e.id AND r.finished_at IS NOT NULL) AS runs FROM events e ORDER BY e.starts_at DESC LIMIT 100`),
    eventPlayerByDevice: (eventId, deviceHash) => one('SELECT * FROM event_players WHERE event_id = ? AND device_hash = ?', eventId, deviceHash),
    getEventPlayer: (id) => one('SELECT * FROM event_players WHERE id = ?', id),
    eventNickTaken: async (eventId, key) => !!(await one('SELECT 1 AS x FROM event_players WHERE event_id = ? AND nick_key = ?', eventId, key)),
    createEventPlayer: (p) => run(
      'INSERT INTO event_players (id, event_id, nick, nick_key, device_hash, child_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      p.id, p.event_id, p.nick, p.nick_key, p.device_hash, p.child_id || null, p.created_at),
    setEventPlayerHidden: (id, v) => run('UPDATE event_players SET hidden = ? WHERE id = ?', v, id),
    eventBoard: (eventId, limit, withHidden) => all(
      `SELECT p.id AS player_id, p.nick AS nick, p.hidden AS hidden, MAX(r.score) AS score, COUNT(r.id) AS runs
       FROM event_players p JOIN rush_runs r ON r.player_id = p.id AND r.finished_at IS NOT NULL
       WHERE p.event_id = ? ${withHidden ? '' : 'AND p.hidden = 0'}
       GROUP BY p.id ORDER BY score DESC, MIN(r.finished_at) ASC LIMIT ?`, eventId, limit),
    eventCounts: (eventId) => one(`SELECT (SELECT COUNT(*) FROM event_players WHERE event_id = ?1) AS players,
      (SELECT COUNT(*) FROM rush_runs WHERE event_id = ?1 AND finished_at IS NOT NULL) AS runs`, eventId),

    // задача дня
    putDaily: (day, solver, solved, ms, now) => run(
      'INSERT OR IGNORE INTO daily_solves (day, solver, solved, ms, created_at) VALUES (?, ?, ?, ?, ?)', day, solver, solved, ms, now),
    dailyStats: (day, ms) => one(
      `SELECT COUNT(*) AS n, COALESCE(SUM(solved), 0) AS solved,
        COALESCE(SUM(CASE WHEN solved = 1 AND ms > ? THEN 1 ELSE 0 END), 0) AS slower FROM daily_solves WHERE day = ?`, ms, day),
    getDaily: (day, solver) => one('SELECT solved, ms FROM daily_solves WHERE day = ? AND solver = ?', day, solver),

    // счётчики и метрики /admin/stats
    metricHit: (day, key) => run('INSERT INTO metric_days (day, key, n) VALUES (?, ?, 1) ON CONFLICT (day, key) DO UPDATE SET n = n + 1', day, key),
    async hypeStatsRaw(from30, fromDay) {
      const runs = await all(`SELECT started_at, finished_at, score, device_hash, event_id, mode FROM rush_runs WHERE started_at >= ? ORDER BY started_at LIMIT 50000`, from30);
      const metrics = await all('SELECT day, key, n FROM metric_days WHERE day >= ? ORDER BY day DESC LIMIT 2000', fromDay);
      const firsts = await all(`SELECT device_hash, MIN(started_at) AS first FROM rush_runs GROUP BY device_hash HAVING first >= ?`, from30);
      return { runs, metrics, firsts };
    },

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
    // Сколько попыток уже в окне (без увеличения): чтобы заблокированному перебору не помог даже верный ключ.
    async peekRate(key, now) {
      const r = await one('SELECT count, reset_at FROM rate_limits WHERE key = ? AND reset_at > ?', key, now);
      return r || { count: 0, reset_at: now };
    },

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
