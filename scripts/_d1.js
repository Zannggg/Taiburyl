// Общие помощники для админ-скриптов: запуск `wrangler d1 execute` и разбор аргументов.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, inline] = a.slice(2).split('=');
      if (inline !== undefined) args[k] = inline;
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) args[k] = argv[++i];
      else args[k] = true;
    } else args._.push(a);
  }
  return args;
}

export function target(args) {
  if (!args.local && !args.remote) {
    console.error('Укажите, с какой базой работать: --remote (боевая) или --local (локальная копия).');
    process.exit(2);
  }
  return {
    db: typeof args.db === 'string' ? args.db : 'taiburyl',
    where: args.remote ? '--remote' : '--local',
    persist: typeof args['persist-to'] === 'string' ? ['--persist-to', args['persist-to']] : [],
  };
}

function wrangler(argv) {
  const win = process.platform === 'win32';
  return execFileSync(win ? 'npx.cmd' : 'npx', ['wrangler', ...argv], {
    encoding: 'utf8', shell: win, maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
  });
}

// SQL передаётся через временный файл, поэтому кавычки и спецсимволы не ломаются.
export function execSql(t, sql) {
  const dir = mkdtempSync(join(tmpdir(), 'tb-'));
  const file = join(dir, 'q.sql');
  try {
    writeFileSync(file, sql, { mode: 0o600 });
    const out = wrangler(['d1', 'execute', t.db, t.where, ...t.persist, '--json', '--file', file]);
    const start = out.search(/^\[/m);
    const parsed = JSON.parse(out.slice(start));
    const last = parsed[parsed.length - 1];
    return last.results || [];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export const sqlStr = (s) => `'${String(s).replace(/'/g, "''")}'`;
