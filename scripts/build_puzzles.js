// Отбор задач для тренажёра из открытой базы Lichess (CC0): https://database.lichess.org/#puzzles
// Запуск: node scripts/build_puzzles.js <путь к lichess_db_puzzle.csv.zst или .csv> [папка вывода = puzzles]
// Нужен Node 22.15+ (встроенная распаковка zstd). Файл базы в репозиторий не кладём (*.csv в .gitignore, .zst лежит вне проекта).
//
// Правила отбора:
//   Popularity ≥ 80, NbPlays ≥ 300, рейтинг < 1800, не больше 4 ходов ребёнка, без слабых превращений (underPromotion).
//   Уровни: 1 (<1000), 2 (1000–1399), 3 (1400–1799). В наборе до PER_SET задач, одна задача попадает только в один набор.
//   В наборах тактики, защиты и «незащищённой фигуры» нет задач на мат: объяснение темы должно совпадать с тем, что на доске.
//   Внутри набора берутся самые популярные (Popularity, затем NbPlays), в файле они идут по возрастанию рейтинга.
// Формат Lichess: FEN — позиция ДО хода соперника; первый ход в Moves делает соперник, дальше решает ребёнок.
// Вывод: puzzles/<theme>-<level>.json = { theme, level, source, license, puzzles: [[id, fen, moves, rating], …] } и puzzles/index.json (число задач в наборах).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';

export const THEMES = ['mateIn1', 'mateIn2', 'mateIn3', 'backRankMate', 'fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck',
  'hangingPiece', 'defensiveMove', 'pawnEndgame', 'rookEndgame'];
// Тема «opening» (тактика в дебюте) убрана в P4: дебютам учит отдельный раздел (scripts/build_openings.js). Наборы opening-1…3
// удалены из puzzles/ без пересборки остальных, чтобы id задач в наборах (и прогресс детей) не поменялись.
const NO_MATE = new Set(['fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'hangingPiece', 'defensiveMove']);
const PER_SET = 72;          // 14 тем × 3 уровня × 72 = 3024
const KEEP = 600;            // запас кандидатов на набор (для снятия повторов между наборами)
const MIN_POPULARITY = 80, MIN_PLAYS = 300, MAX_RATING = 1799, MAX_PLIES = 8;

export const levelOf = (rating) => (rating < 1000 ? 1 : rating < 1400 ? 2 : 3);
const better = (a, b) => b.pop - a.pop || b.plays - a.plays || (a.id < b.id ? -1 : 1);

export async function build(src, outDir) {
  const bins = new Map();
  for (const t of THEMES) for (const l of [1, 2, 3]) bins.set(`${t}-${l}`, []);
  let input = fs.createReadStream(src);
  if (src.endsWith('.zst')) {
    if (!zlib.createZstdDecompress) throw new Error('Нужен Node 22.15+ (zlib.createZstdDecompress) или распакованный .csv');
    input = input.pipe(zlib.createZstdDecompress());
  }
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  let rows = 0, passed = 0, header = null;
  for await (const line of rl) {
    if (!header) { header = line.split(','); continue; }
    rows++;
    // PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
    const f = line.split(',');
    const rating = +f[3], pop = +f[5], plays = +f[6];
    if (!(pop >= MIN_POPULARITY) || !(plays >= MIN_PLAYS) || !(rating <= MAX_RATING)) continue;
    const plies = f[2].split(' ').length;
    if (plies < 2 || plies % 2 || plies > MAX_PLIES) continue;
    const themes = f[7].split(' ');
    if (themes.includes('underPromotion')) continue;
    if (!/^[A-Za-z0-9]{1,16}$/.test(f[0])) continue;
    const mate = themes.includes('mate');
    const level = levelOf(rating);
    let used = false;
    for (const t of themes) {
      const bin = bins.get(`${t}-${level}`);
      if (!bin || (mate && NO_MATE.has(t))) continue;
      bin.push({ id: f[0], fen: f[1], moves: f[2], rating, pop, plays });
      used = true;
      if (bin.length > KEEP * 4) { bin.sort(better); bin.length = KEEP; }
    }
    if (used) passed++;
  }
  // сначала самые бедные наборы: им достаются общие задачи, богатым хватит остальных
  const order = [...bins.entries()].map(([k, v]) => { v.sort(better); return [k, v]; }).sort((a, b) => a[1].length - b[1].length);
  const taken = new Set(), index = {};
  fs.mkdirSync(outDir, { recursive: true });
  for (const [key, cand] of order) {
    const pick = [];
    for (const p of cand) { if (pick.length >= PER_SET) break; if (!taken.has(p.id)) { taken.add(p.id); pick.push(p); } }
    pick.sort((a, b) => a.rating - b.rating || (a.id < b.id ? -1 : 1));
    const [theme, level] = [key.slice(0, key.lastIndexOf('-')), +key.slice(key.lastIndexOf('-') + 1)];
    fs.writeFileSync(path.join(outDir, `${key}.json`), JSON.stringify({
      theme, level, source: 'database.lichess.org', license: 'CC0',
      puzzles: pick.map((p) => [p.id, p.fen, p.moves, p.rating]),
    }) + '\n');
    index[key] = pick.length;
  }
  const sorted = Object.fromEntries(Object.keys(index).sort().map((k) => [k, index[k]]));
  fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify({ source: 'database.lichess.org', license: 'CC0', sets: sorted }) + '\n');
  return { rows, passed, total: taken.size, sets: sorted };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const src = process.argv[2];
  if (!src) { console.error('Запуск: node scripts/build_puzzles.js <lichess_db_puzzle.csv.zst> [папка вывода]'); process.exit(1); }
  const r = await build(src, process.argv[3] || 'puzzles');
  console.log(`строк в базе: ${r.rows}, прошли фильтр: ${r.passed}, отобрано: ${r.total}`);
  console.log(Object.entries(r.sets).map(([k, n]) => `${k}: ${n}`).join('\n'));
}
