#!/usr/bin/env node
// SQL для D1 Console (без wrangler): скрипт ничего не выполняет, только печатает запросы. Сам SQL лежит в functions/_lib/db.js (adminSql).
//   node scripts/space_admin.js newkey  <код-группы-или-семьи>   новый ключ (если потеряли); старый перестаёт работать
//   node scripts/space_admin.js newcode <старый-код>              новый код для детей
//   node scripts/space_admin.js delete  <код>                     удалить группу/семью со всеми детьми и прогрессом
//   node scripts/space_admin.js stats                             сколько групп и семей, активных за 7 и 30 дней
import { adminSql } from '../functions/_lib/db.js';
import { generateCode, generateKey, normalizeCode, normalizeKey } from '../functions/_lib/codes.js';
import { keyHash } from '../functions/_lib/auth.js';

const [cmd, arg] = process.argv.slice(2);
const code = normalizeCode(arg);
const needCode = () => {
  if (code.length !== 6) { console.error('Нужен код группы или семьи (6 символов).'); process.exit(2); }
};
const print = (lines) => console.log(lines.join('\n'));

if (cmd === 'newkey') {
  needCode();
  const key = generateKey();
  console.log(`-- Новый ключ (передайте владельцу, в базе будет только хеш): ${key}`);
  print(adminSql.newKey(code, await keyHash(normalizeKey(key))));
} else if (cmd === 'newcode') {
  needCode();
  const fresh = generateCode(6);
  console.log(`-- Новый код для детей: ${fresh} (старый ${code} перестанет работать)`);
  print(adminSql.newCode(code, fresh));
} else if (cmd === 'delete') {
  needCode();
  console.log(`-- Удаление группы/семьи с кодом ${code}: дети, прогресс, звёзды, токены. Проверьте код перед запуском.`);
  print(adminSql.deleteSpace(code));
} else if (cmd === 'stats') {
  print(adminSql.stats());
} else {
  console.error('Команды: newkey <код> | newcode <код> | delete <код> | stats');
  process.exit(2);
}
