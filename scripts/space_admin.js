#!/usr/bin/env node
// Администрирование групп и семей по ключу БЕЗ Wrangler: скрипт ничего не отправляет в базу, а печатает SQL.
// Вставьте его в Cloudflare → D1 → ваша база → Console и нажмите Execute.
//
//   node scripts/space_admin.js new-key  --code ABC234       новый ключ (если потеряли); старый перестаёт работать
//   node scripts/space_admin.js new-code --code ABC234       новый код для детей (старый перестаёт работать)
//   node scripts/space_admin.js delete   --code ABC234       удалить группу/семью, детей, прогресс, звёзды
//   node scripts/space_admin.js stats                        сколько групп и семей, активных за 7 и 30 дней
//   node scripts/space_admin.js find     --name "клуб"       найти группу/семью по части названия (код, тип, последний вход)
// Вместо --code можно указать --id <id группы>. Новый ключ печатается один раз и нигде не сохраняется: передайте его владельцу.
import { parseArgs, sqlStr } from './_d1.js';
import { generateCode, generateKey, normalizeCode, normalizeKey } from '../functions/_lib/codes.js';
import { keyHash } from '../functions/_lib/space.js';

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];
const usage = () => { console.error('Использование: node scripts/space_admin.js new-key|new-code|delete|stats|find [--code КОД | --id ID | --name ТЕКСТ]'); process.exit(2); };

const where = () => {
  if (typeof args.code === 'string') {
    const c = normalizeCode(args.code);
    if (c.length !== 6) { console.error('Код для детей — 6 знаков.'); process.exit(2); }
    return `join_code = ${sqlStr(c)}`;
  }
  if (typeof args.id === 'string' && /^[0-9a-f-]{8,40}$/i.test(args.id)) return `id = ${sqlStr(args.id)}`;
  usage();
};
const head = (w) => {
  console.log('-- 1) Проверьте, что нашлась та группа/семья (должна вернуться одна строка):');
  console.log(`SELECT id, type, name, join_code, last_active_at FROM groups WHERE ${w} AND teacher_id IS NULL;`);
  console.log('\n-- 2) Потом выполните:');
};

if (cmd === 'new-key') {
  const w = where();
  const key = generateKey();
  const hash = await keyHash(normalizeKey(key));
  head(w);
  console.log(`UPDATE groups SET key_hash = ${sqlStr(hash)} WHERE ${w} AND teacher_id IS NULL;`);
  console.log(`\nНовый ключ: ${key}\nПередайте его владельцу безопасным способом. Прежний ключ больше не работает.`);
} else if (cmd === 'new-code') {
  const w = where();
  const code = generateCode(6);
  head(w);
  console.log(`UPDATE groups SET join_code = ${sqlStr(code)} WHERE ${w} AND teacher_id IS NULL;`);
  console.log(`\nНовый код для детей: ${code}\nЕсли база ответит UNIQUE constraint failed (такой код уже есть), запустите скрипт ещё раз.`);
} else if (cmd === 'delete') {
  const w = where();
  const ids = `(SELECT id FROM groups WHERE ${w} AND teacher_id IS NULL)`;
  head(w);
  console.log(`DELETE FROM progress WHERE child_id IN (SELECT id FROM children WHERE group_id IN ${ids});
DELETE FROM class_stars WHERE group_id IN ${ids};
DELETE FROM class_aul WHERE group_id IN ${ids};
DELETE FROM group_tokens WHERE group_id IN ${ids};
DELETE FROM children WHERE group_id IN ${ids};
DELETE FROM groups WHERE ${w} AND teacher_id IS NULL;`);
  console.log('\nГруппа/семья, дети и весь их прогресс будут удалены без возможности восстановления.');
} else if (cmd === 'stats') {
  console.log(`-- Сколько групп и семей по ключу, активных за 7 и 30 дней (last_active_at):
SELECT type,
       COUNT(*) AS total,
       SUM(last_active_at >= CAST(strftime('%s','now') AS INTEGER) - 7*86400)  AS active_7d,
       SUM(last_active_at >= CAST(strftime('%s','now') AS INTEGER) - 30*86400) AS active_30d,
       (SELECT COUNT(*) FROM children c WHERE c.group_id IN (SELECT id FROM groups g2 WHERE g2.type = groups.type AND g2.teacher_id IS NULL)) AS children
FROM groups WHERE teacher_id IS NULL GROUP BY type;`);
} else if (cmd === 'find' && typeof args.name === 'string') {
  const like = `%${args.name.replace(/[%_\\]/g, '')}%`;
  console.log(`SELECT id, type, name, join_code, datetime(last_active_at, 'unixepoch') AS last_active FROM groups WHERE teacher_id IS NULL AND name LIKE ${sqlStr(like)} ORDER BY last_active_at DESC LIMIT 20;`);
} else usage();
