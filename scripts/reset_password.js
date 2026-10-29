#!/usr/bin/env node
// Ручной сброс пароля (писем сайт не отправляет).
// Запуск: node scripts/reset_password.js user@example.com --remote
// Печатает временный пароль один раз; все сессии пользователя закрываются.
//
// Без Wrangler: добавьте --sql — скрипт ничего не отправляет в базу, а печатает SQL.
// Вставьте его в Cloudflare → D1 → ваша база → Console и нажмите Execute.
import { parseArgs, target, execSql, sqlStr } from './_d1.js';
import { hashPassword, iterationsFor } from '../functions/_lib/crypto.js';
import { generateCode } from '../functions/_lib/codes.js';

const args = parseArgs(process.argv.slice(2));
const sqlOnly = args.sql === true;
const t = sqlOnly ? null : target(args);
const email = String(args._[0] || '').trim().toLowerCase();
if (!/^[^\s@'"\;]+@[^\s@'"\;]+\.[^\s@'"\;]+$/.test(email)) {
  console.error('Использование: node scripts/reset_password.js email@example.com --remote|--local');
  process.exit(2);
}

if (sqlOnly) {
  const temp = `${generateCode(4)}-${generateCode(4)}-${generateCode(4)}`;
  const hash = await hashPassword(temp, iterationsFor(process.env));
  console.log(`Временный пароль для ${email}:  ${temp}\n`);
  console.log('-- Вставьте в D1 Console (если пользователя с таким email нет, ничего не изменится):');
  console.log(`DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = ${sqlStr(email)});`);
  console.log(`UPDATE users SET password_hash = ${sqlStr(hash)} WHERE email = ${sqlStr(email)};`);
  console.log('\nПередайте пароль пользователю безопасным способом и попросите сразу сменить его.');
  process.exit(0);
}

const found = execSql(t, `SELECT id FROM users WHERE email = ${sqlStr(email)};`);
if (found.length !== 1) {
  console.error('Пользователь с таким email не найден.');
  process.exit(1);
}
const userId = found[0].id;
const temp = `${generateCode(4)}-${generateCode(4)}-${generateCode(4)}`; // 12 знаков из 31, ≈ 59 бит
const hash = await hashPassword(temp, iterationsFor(process.env));

execSql(t, `UPDATE users SET password_hash = ${sqlStr(hash)} WHERE id = ${sqlStr(userId)};
DELETE FROM sessions WHERE user_id = ${sqlStr(userId)};`);

console.log(`Временный пароль для ${email}:  ${temp}`);
console.log('Передайте его пользователю безопасным способом и попросите сразу сменить пароль.');
