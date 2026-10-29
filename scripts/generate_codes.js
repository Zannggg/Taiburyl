#!/usr/bin/env node
// Пачка кодов доступа. CSV — для раздачи/продажи через Kaspi, SQL — для загрузки в базу.
// Запуск: node scripts/generate_codes.js --plan family_month --count 100 --remote [--out codes.csv] [--no-apply]
import { writeFileSync } from 'node:fs';
import { parseArgs, target, execSql } from './_d1.js';
import { generateCode, formatAccessCode } from '../functions/_lib/codes.js';
import { PLANS } from '../functions/_lib/validate.js';

const args = parseArgs(process.argv.slice(2));
const plan = args.plan;
const count = parseInt(args.count, 10);
if (!PLANS.includes(plan) || !(count >= 1 && count <= 5000)) {
  console.error(`Использование: --plan ${PLANS.join('|')} --count 1..5000 --remote|--local [--out codes.csv] [--no-apply]`);
  process.exit(2);
}
const t = target(args);
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const csvPath = typeof args.out === 'string' ? args.out : `codes_${plan}_${stamp}.csv`;

const codes = new Set();
while (codes.size < count) codes.add(generateCode(12));

const rows = [...codes];
writeFileSync(csvPath, 'code,plan\n' + rows.map((c) => `${formatAccessCode(c)},${plan}`).join('\n') + '\n', { mode: 0o600 });
const sql = rows.map((c) =>
  `INSERT INTO access_codes (id, code, plan) VALUES ('${crypto.randomUUID()}', '${c}', '${plan}');`).join('\n');

if (args['no-apply']) {
  const sqlPath = csvPath.replace(/\.csv$/, '') + '.sql';
  writeFileSync(sqlPath, sql + '\n', { mode: 0o600 });
  console.log(`CSV: ${csvPath}\nSQL: ${sqlPath} (загрузите: npx wrangler d1 execute ${t.db} ${t.where} --file ${sqlPath})`);
} else {
  execSql(t, sql);
  console.log(`В базу добавлено кодов: ${count}\nCSV: ${csvPath}`);
}
console.log('CSV содержит действующие коды — не коммитьте его и не пересылайте открыто.');
