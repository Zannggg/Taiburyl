#!/usr/bin/env node
// Ручной сброс пароля (писем сайт не отправляет).
// Запуск: node scripts/reset_password.js user@example.com --remote
// Печатает временный пароль один раз; все сессии пользователя закрываются.
import { parseArgs, target, execSql, sqlStr } from './_d1.js';
import { hashPassword, iterationsFor } from '../functions/_lib/crypto.js';
import { generateCode } from '../functions/_lib/codes.js';

const args = parseArgs(process.argv.slice(2));
const t = target(args);
const email = String(args._[0] || '').trim().toLowerCase();
if (!/^[^\s@'"\;]+@[^\s@'"\;]+\.[^\s@'"\;]+$/.test(email)) {
  console.error('Использование: node scripts/reset_password.js email@example.com --remote|--local');
  process.exit(2);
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
