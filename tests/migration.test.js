// Миграция 0003 (группы и семьи по ключу) сохраняет прежние данные: группы учителей с аккаунтом, детей, прогресс, токены.
// Считает строки до и после — так же, как перед боевой базой: SELECT COUNT(*) FROM groups; SELECT COUNT(*) FROM group_tokens;
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.js';

const STATE2 = join(ROOT, 'tests', '.state-migration');
const run = (args) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE2, '--json', ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const file = (f) => run(['--file', f]);
const q = (s) => JSON.parse(run(['--command', s]).replace(/^[^[]*/, ''))[0].results;

test('миграция 0003 на данных 0001+0002: ничего не теряется, CHECK и новые поля работают; копия для консоли даёт тот же результат', () => {
  rmSync(STATE2, { recursive: true, force: true });
  file('migrations/0001_init.sql'); file('migrations/0002_support.sql');
  run(['--command', `INSERT INTO users (id,email,password_hash,role,lang,consent_at,consent_version,adult_confirmed,created_at) VALUES ('u1','t@example.com','h','teacher','kk',1,'v',1,1), ('u2','p@example.com','h','parent','ru',1,'v',1,1)`]);
  run(['--command', `INSERT INTO groups (id,teacher_id,name,join_code,created_at) VALUES ('g1','u1','Группа А','ABCDEF',100),('g2','u1','Группа Б','GHJKMN',200)`]);
  run(['--command', `INSERT INTO children (id,owner_id,nickname,avatar,group_id,created_at) VALUES ('c1','u2','Арлан','at','g1',300),('c2','u2','Дина','pil',NULL,301)`]);
  run(['--command', `INSERT INTO progress (id,child_id,aul_id,task_id,status,stars,tumar_id,updated_at) VALUES ('p1','c1','chess.board','lesson','solved',3,'t',400),('p2','c2','chess.rook','lesson','started',0,NULL,401)`]);
  run(['--command', `INSERT INTO group_tokens (id,group_id,token_hash,expires_at,created_at) VALUES ('k1','g1','hash1',9999999999,500)`]);
  const before = { groups: q('SELECT COUNT(*) AS n FROM groups')[0].n, tokens: q('SELECT COUNT(*) AS n FROM group_tokens')[0].n, children: q('SELECT COUNT(*) AS n FROM children')[0].n, progress: q('SELECT COUNT(*) AS n FROM progress')[0].n };
  assert.deepEqual(before, { groups: 2, tokens: 1, children: 2, progress: 2 });

  file('migrations/0003_spaces.sql');
  const after = { groups: q('SELECT COUNT(*) AS n FROM groups')[0].n, tokens: q('SELECT COUNT(*) AS n FROM group_tokens')[0].n, children: q('SELECT COUNT(*) AS n FROM children')[0].n, progress: q('SELECT COUNT(*) AS n FROM progress')[0].n };
  assert.deepEqual(after, before);
  const g = q(`SELECT id,type,teacher_id,name,join_code,key_hash,plan,plan_expires_at,created_at,last_active_at FROM groups ORDER BY id`);
  assert.deepEqual(g[0], { id: 'g1', type: 'group', teacher_id: 'u1', name: 'Группа А', join_code: 'ABCDEF', key_hash: null, plan: null, plan_expires_at: null, created_at: 100, last_active_at: 100 });
  assert.equal(q(`SELECT group_id FROM children WHERE id='c1'`)[0].group_id, 'g1');
  assert.equal(q(`SELECT stars,tumar_id FROM progress WHERE id='p1'`)[0].stars, 3);
  assert.equal(q(`SELECT COUNT(*) AS n FROM sqlite_master WHERE name LIKE '\\_bk\\_%' ESCAPE '\\'`)[0].n, 0, 'остались временные копии');
  // группа без аккаунта и без ключа запрещена; ребёнок без владельца и без группы запрещён; группа по ключу и ребёнок без владельца разрешены
  assert.throws(() => run(['--command', `INSERT INTO groups (id,type,name,join_code,created_at,last_active_at) VALUES ('x','group','Н','ZZZZZZ',1,1)`]));
  assert.throws(() => run(['--command', `INSERT INTO children (id,nickname,avatar,created_at) VALUES ('x','Н','at',1)`]));
  run(['--command', `INSERT INTO groups (id,type,key_hash,name,join_code,created_at,last_active_at) VALUES ('s1','family','kh','Отбасы','QQQQQQ',1,1)`]);
  run(['--command', `INSERT INTO children (id,nickname,avatar,group_id,created_at) VALUES ('c3','Н','at','s1',1)`]);
  // копия без комментариев (для D1 Console) на тех же данных даёт тот же результат
  rmSync(STATE2, { recursive: true, force: true });
  file('migrations/0001_init.sql'); file('migrations/0002_support.sql');
  run(['--command', `INSERT INTO users (id,email,password_hash,role,lang,consent_at,consent_version,adult_confirmed,created_at) VALUES ('u1','t@example.com','h','teacher','kk',1,'v',1,1)`]);
  run(['--command', `INSERT INTO groups (id,teacher_id,name,join_code,created_at) VALUES ('g1','u1','Группа А','ABCDEF',100)`]);
  file('migrations/console/0003_spaces.sql');
  assert.equal(q('SELECT COUNT(*) AS n FROM groups')[0].n, 1);
  assert.ok(!/--/.test(readFileSync(join(ROOT, 'migrations/console/0003_spaces.sql'), 'utf8')), 'в копии для консоли остались комментарии');
  rmSync(STATE2, { recursive: true, force: true });
});

test('миграция 0004 (трек и домашние задания) на данных 0001–0003: ничего не теряется, у старых групп трек «сказки»; копия для консоли та же', () => {
  for (const f of ['migrations/0004_homework.sql', 'migrations/console/0004_homework.sql']) {
    rmSync(STATE2, { recursive: true, force: true });
    file('migrations/0001_init.sql'); file('migrations/0002_support.sql'); file('migrations/0003_spaces.sql');
    run(['--command', `INSERT INTO groups (id,type,key_hash,name,join_code,created_at,last_active_at) VALUES ('s1','group','kh1','Топ','QQQQQQ',1,1),('s2','family','kh2','Отбасы','WWWWWW',1,1)`]);
    run(['--command', `INSERT INTO children (id,nickname,avatar,group_id,created_at) VALUES ('c1','Арлан','at','s1',1)`]);
    run(['--command', `INSERT INTO progress (id,child_id,aul_id,task_id,status,stars,updated_at) VALUES ('p1','c1','chess.board','lesson','solved',3,2)`]);
    run(['--command', `INSERT INTO class_stars (id,group_id,child_id,aul_id,created_at) VALUES ('z1','s1','c1','chess.board',3)`]);
    file(f);
    assert.deepEqual(q(`SELECT id, track FROM groups ORDER BY id`), [{ id: 's1', track: 'tales' }, { id: 's2', track: 'tales' }]);
    assert.deepEqual([q('SELECT COUNT(*) AS n FROM children')[0].n, q('SELECT COUNT(*) AS n FROM progress')[0].n, q('SELECT COUNT(*) AS n FROM class_stars')[0].n], [1, 1, 1]);
    assert.throws(() => run(['--command', `UPDATE groups SET track = 'chess' WHERE id = 's1'`]));
    run(['--command', `INSERT INTO homework (id,group_id,theme,level,puzzle_ids,due_at,created_at) VALUES ('h1','s1','fork',1,'["a"]',10,1)`]);
    run(['--command', `INSERT INTO puzzle_attempts (child_id,puzzle_id,theme,level,solved,errors,hints,updated_at) VALUES ('c1','a','fork',1,1,0,0,1)`]);
    assert.throws(() => run(['--command', `INSERT INTO homework (id,group_id,theme,level,puzzle_ids,due_at,created_at) VALUES ('h2','s1','fork',4,'[]',10,1)`]));
  }
  assert.ok(!/--/.test(readFileSync(join(ROOT, 'migrations/console/0004_homework.sql'), 'utf8')), 'в копии для консоли остались комментарии');
  rmSync(STATE2, { recursive: true, force: true });
});

test('миграция 0005 (аккаунты: имя и Google) на данных 0001–0004: пользователи на месте, google_sub уникален; копия для консоли та же', () => {
  for (const f of ['migrations/0005_accounts.sql', 'migrations/console/0005_accounts.sql']) {
    rmSync(STATE2, { recursive: true, force: true });
    for (const m of ['0001_init', '0002_support', '0003_spaces', '0004_homework']) file(`migrations/${m}.sql`);
    run(['--command', `INSERT INTO users (id,email,password_hash,role,lang,consent_at,consent_version,adult_confirmed,created_at) VALUES ('u1','t@example.com','h','teacher','kk',1,'v',1,1),('u2','p@example.com','h','parent','ru',1,'v',1,1)`]);
    file(f);
    assert.deepEqual(q(`SELECT id, name, google_sub FROM users ORDER BY id`), [{ id: 'u1', name: null, google_sub: null }, { id: 'u2', name: null, google_sub: null }]);
    run(['--command', `UPDATE users SET google_sub = 'g1', name = 'Айгерім' WHERE id = 'u1'`]);
    assert.throws(() => run(['--command', `UPDATE users SET google_sub = 'g1' WHERE id = 'u2'`]), 'google_sub должен быть уникальным');
  }
  assert.ok(!/--/.test(readFileSync(join(ROOT, 'migrations/console/0005_accounts.sql'), 'utf8')));
  rmSync(STATE2, { recursive: true, force: true });
});

test('миграция 0006 (отчёты теста) на данных 0001–0005: дети на месте, CHECK работает; копия для консоли та же', () => {
  for (const f of ['migrations/0006_assessments.sql', 'migrations/console/0006_assessments.sql']) {
    rmSync(STATE2, { recursive: true, force: true });
    for (const m of ['0001_init', '0002_support', '0003_spaces', '0004_homework', '0005_accounts']) file(`migrations/${m}.sql`);
    run(['--command', `INSERT INTO groups (id,type,key_hash,name,join_code,created_at,last_active_at,track) VALUES ('g1','group','kh1','Клуб','QQQQQQ',1,1,'puzzles')`]);
    run(['--command', `INSERT INTO children (id,nickname,avatar,group_id,created_at) VALUES ('c1','Тұлпар','at','g1',1)`]);
    file(f);
    assert.deepEqual(q(`SELECT COUNT(*) AS n FROM children`), [{ n: 1 }]);
    run(['--command', `INSERT INTO assessments (child_id,rating,solved,total,themes,created_at) VALUES ('c1',1240,8,12,'{"fork":1}',1)`]);
    assert.throws(() => run(['--command', `INSERT INTO assessments (child_id,rating,solved,total,themes,created_at) VALUES ('c1',50,8,12,'{}',1)`]), 'рейтинг вне 100–3000');
    assert.deepEqual(q(`SELECT rating, solved, total FROM assessments`), [{ rating: 1240, solved: 8, total: 12 }]);
  }
  assert.ok(!/--/.test(readFileSync(join(ROOT, 'migrations/console/0006_assessments.sql'), 'utf8')));
  rmSync(STATE2, { recursive: true, force: true });
});

test('миграция 0007 (роль «для себя») на данных 0001–0006: пользователи и дети на месте, «свой профиль» — один на аккаунт; копия для консоли та же', () => {
  for (const f of ['migrations/0007_self_learner.sql', 'migrations/console/0007_self_learner.sql']) {
    rmSync(STATE2, { recursive: true, force: true });
    for (const m of ['0001_init', '0002_support', '0003_spaces', '0004_homework', '0005_accounts', '0006_assessments']) file(`migrations/${m}.sql`);
    run(['--command', `INSERT INTO users (id,email,password_hash,role,lang,consent_at,consent_version,adult_confirmed,created_at) VALUES ('u1','p@example.com','h','parent','kk',1,'v',1,1)`]);
    run(['--command', `INSERT INTO children (id,owner_id,nickname,avatar,created_at) VALUES ('c1','u1','Арлан','at',1)`]);
    file(f);
    assert.deepEqual(q(`SELECT self_learner FROM users`), [{ self_learner: 0 }]);
    assert.deepEqual(q(`SELECT is_self FROM children`), [{ is_self: 0 }]);
    run(['--command', `INSERT INTO children (id,owner_id,nickname,avatar,created_at,is_self) VALUES ('s1','u1','self','tulpar',1,1)`]);
    assert.throws(() => run(['--command', `INSERT INTO children (id,owner_id,nickname,avatar,created_at,is_self) VALUES ('s2','u1','self','tulpar',1,1)`]), 'второй «свой профиль» запрещён');
    assert.throws(() => run(['--command', `UPDATE users SET self_learner = 2`]), 'CHECK self_learner');
  }
  assert.ok(!/--/.test(readFileSync(join(ROOT, 'migrations/console/0007_self_learner.sql'), 'utf8')));
  rmSync(STATE2, { recursive: true, force: true });
});

test('миграция 0008 (подписки) на данных 0001–0007: пользователи на месте, тарифы заведены, CHECK и каскад при удалении аккаунта; копия для консоли та же', () => {
  for (const f of ['migrations/0008_subscriptions.sql', 'migrations/console/0008_subscriptions.sql']) {
    rmSync(STATE2, { recursive: true, force: true });
    for (const m of ['0001_init', '0002_support', '0003_spaces', '0004_homework', '0005_accounts', '0006_assessments', '0007_self_learner']) file(`migrations/${m}.sql`);
    run(['--command', `INSERT INTO users (id,email,password_hash,role,lang,consent_at,consent_version,adult_confirmed,created_at) VALUES ('u1','p@example.com','h','parent','kk',1,'v',1,1)`]);
    file(f);
    assert.deepEqual(q(`SELECT COUNT(*) AS n FROM users`), [{ n: 1 }]);
    assert.deepEqual(q(`SELECT id, price_kzt FROM plans ORDER BY id`), [{ id: 'coach', price_kzt: 9990 }, { id: 'family', price_kzt: null }, { id: 'personal', price_kzt: 1490 }]);
    run(['--command', `INSERT INTO subscriptions (id,account_id,plan,starts_at,ends_at,amount_kzt,note,created_by,created_at) VALUES ('s1','u1','personal',1,100,490,'Kaspi','a@example.com',1)`]);
    assert.throws(() => run(['--command', `INSERT INTO subscriptions (id,account_id,plan,starts_at,ends_at,amount_kzt,created_by,created_at) VALUES ('s2','u1','gold',1,100,0,'a',1)`]), 'неизвестный тариф');
    assert.throws(() => run(['--command', `INSERT INTO subscriptions (id,account_id,plan,starts_at,ends_at,amount_kzt,created_by,created_at) VALUES ('s3','u1','personal',100,50,0,'a',1)`]), 'конец раньше начала');
    run(['--command', `DELETE FROM users WHERE id = 'u1'`]);
    assert.deepEqual(q(`SELECT COUNT(*) AS n FROM subscriptions`), [{ n: 0 }]);
  }
  assert.ok(!/--/.test(readFileSync(join(ROOT, 'migrations/console/0008_subscriptions.sql'), 'utf8')));
  rmSync(STATE2, { recursive: true, force: true });
});
