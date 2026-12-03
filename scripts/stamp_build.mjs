// Версия по хешу сборки. Запускается из deploy.sh после копирования файлов: node scripts/stamp_build.mjs deploy
//
// Зачем: Cloudflare на уровне зоны (Caching → Browser Cache TTL) отдаёт js/css с «max-age=14400» поверх _headers,
// поэтому браузер (особенно Safari) до 4 часов берёт старые скрипты из кэша, а HTML (no-cache) уже новый.
// Решение: в каждом .html ссылки на свои .js/.css/.json/.webmanifest получают ?v=<хеш содержимого файла>.
// Изменился файл — изменился адрес, старый кэш просто не используется; не изменился — остаётся в кэше.
// Данные, которые код грузит сам (puzzles/, openings/), версионируются меткой <meta name="tb-data" content="<хеш>">.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, resolve, sep } from 'node:path';

const STAMP_EXT = /\.(js|mjs|css|json|webmanifest)$/i;
const hashOf = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);

function walk(dir, out = []) {
  for (const n of readdirSync(dir).sort()) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

/* хеш набора файлов (пути + содержимое) */
export function treeHash(root, dirs) {
  const h = createHash('sha256');
  for (const d of dirs) {
    const abs = join(root, d);
    if (!existsSync(abs)) continue;
    for (const f of walk(abs)) { h.update(relative(root, f).split(sep).join('/')); h.update(readFileSync(f)); }
  }
  return h.digest('hex').slice(0, 10);
}

/* одна страница: локальные src/href на файлы сборки → ?v=<хеш>; внешние адреса, якоря и несуществующие файлы не трогаем.
   Повторный запуск не дублирует метку (старая ?v= заменяется). */
export function stampHtml(html, htmlPath, root, data) {
  const base = dirname(htmlPath);
  let n = 0;
  html = html.replace(/\b(src|href)=(["'])([^"'#?]+)(\?v=[0-9a-f]+)?\2/g, (m, attr, q, url) => {
    if (/^[a-z]+:|^\/\//i.test(url) || !STAMP_EXT.test(url)) return m;
    const file = url.startsWith('/') ? join(root, url) : resolve(base, url);
    if (!file.startsWith(resolve(root)) || !existsSync(file) || statSync(file).isDirectory()) return m;
    n++;
    return `${attr}=${q}${url}?v=${hashOf(readFileSync(file))}${q}`;
  });
  if (data) {
    const meta = `<meta name="tb-data" content="${data}">`;
    if (/<meta name="tb-data" content="[^"]*">/.test(html)) html = html.replace(/<meta name="tb-data" content="[^"]*">/, meta);
    else if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (h) => `${h}\n${meta}`);
  }
  return { html, n };
}

export function stampDir(root) {
  root = resolve(root);
  const data = treeHash(root, ['puzzles', 'openings']);
  const pages = walk(root).filter((f) => f.endsWith('.html'));
  let total = 0;
  for (const p of pages) {
    const { html, n } = stampHtml(readFileSync(p, 'utf8'), p, root, data);
    writeFileSync(p, html); total += n;
  }
  return { pages: pages.length, refs: total, data };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const r = stampDir(process.argv[2] || 'deploy');
  console.log(`stamp: ${r.pages} страниц, ${r.refs} ссылок с ?v=, данные ${r.data}`);
}
