#!/usr/bin/env node
// Полный экспорт всех таблиц в один JSON (для бэкапа и переезда на свой сервер).
// Запуск: node scripts/export.js --remote --out export.json    (или --local [--persist-to DIR])
import { writeFileSync, chmodSync } from 'node:fs';
import { parseArgs, target, execSql } from './_d1.js';
import { TABLES } from '../functions/_lib/db.js';

const args = parseArgs(process.argv.slice(2));
const t = target(args);
const out = typeof args.out === 'string' ? args.out : `export-${new Date().toISOString().slice(0, 10)}.json`;
const PAGE = 5000;

const tables = {};
for (const name of TABLES) {
  const rows = [];
  for (let offset = 0; ; offset += PAGE) {
    const page = execSql(t, `SELECT * FROM ${name} ORDER BY 1 LIMIT ${PAGE} OFFSET ${offset};`);
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  tables[name] = rows;
}

const dump = {
  format: 'taiburyl-export',
  version: 1,
  exported_at: new Date().toISOString(),
  counts: Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length])),
  tables,
};
writeFileSync(out, JSON.stringify(dump, null, 2), { mode: 0o600 });
try { chmodSync(out, 0o600); } catch { /* Windows */ }
console.log(`Готово: ${out}`);
console.log(JSON.stringify(dump.counts));
console.log('Файл содержит email и хеши паролей — храните его как секрет и не коммитьте.');
