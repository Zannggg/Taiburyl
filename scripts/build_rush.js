// Пул задач «Жылдам» (Puzzle Rush) и задачи дня из наборов puzzles/<тема>-<уровень>.json (Lichess, CC0).
// Запуск: node scripts/build_rush.js  (после scripts/build_puzzles.js)
// Отбор: короткие задачи (до 2 ходов игрока, т. е. до 4 полуходов в решении) — их решают за секунды.
// Вывод: puzzles/rush.json = { source, license, puzzles: [[id, fen, moves, rating, theme], …] } (по возрастанию рейтинга) — для сайта;
//        functions/_lib/rushpool.js — те же id и рейтинги в одну строку — сервер выдаёт по ним последовательность и проверяет итог.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_PLIES = 4;

export function buildRush() {
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'puzzles/index.json'), 'utf8'));
  const out = [];
  for (const key of Object.keys(idx.sets)) {
    const set = JSON.parse(fs.readFileSync(path.join(ROOT, 'puzzles', key + '.json'), 'utf8'));
    for (const p of set.puzzles) if (p[2].split(' ').length <= MAX_PLIES) out.push([p[0], p[1], p[2], p[3], set.theme]);
  }
  out.sort((a, b) => a[3] - b[3] || (a[0] < b[0] ? -1 : 1));
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const list = buildRush();
  fs.writeFileSync(path.join(ROOT, 'puzzles/rush.json'), JSON.stringify({ source: 'database.lichess.org', license: 'CC0', puzzles: list }));
  const flat = list.map((p) => `${p[0]}:${p[3]}`).join(',');
  fs.writeFileSync(path.join(ROOT, 'functions/_lib/rushpool.js'),
    '// Сгенерировано scripts/build_rush.js — не править руками. id:рейтинг задач «Жылдам» (puzzles/rush.json), по возрастанию рейтинга.\n' +
    `export const RUSH_POOL_RAW = '${flat}';\n`);
  const h = {};
  list.forEach((p) => { const b = Math.floor(p[3] / 100) * 100; h[b] = (h[b] || 0) + 1; });
  console.log(`rush: ${list.length} задач`, h);
}
