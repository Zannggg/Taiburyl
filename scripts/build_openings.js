// Дебюты для трека «Ойнай аламын»: линии и названия — из открытой базы lichess-org/chess-openings (CC0 1.0),
// задачи — из базы задач Lichess (CC0) по полю OpeningTags. Своих ходов не придумываем: линия = одна строка базы целиком.
// Запуск: node scripts/build_openings.js <папка с a.tsv…e.tsv> <lichess_db_puzzle.csv.zst или .csv> [файл вывода = openings/index.json]
//   a–e.tsv: https://github.com/lichess-org/chess-openings (столбцы eco, name, pgn). Базы в репозиторий не кладём.
// Вывод: { source, license, openings: [{ id, side, eco, name, pgn, san:[…], uci:[…], puzzles:[[id, fen, moves, rating], …] }] }
// Задачи: те же правила, что в build_puzzles.js (Popularity ≥ 80, NbPlays ≥ 300, рейтинг < 1800, ≤ 4 ходов ребёнка),
//   метка дебюта из TAGS, сначала задачи, где решает сторона ребёнка в этом дебюте; до PER задач, по возрастанию рейтинга.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { Chess } from '../vendor/chess.js';

/* порядок = порядок на экране. name + plies однозначно задают строку базы (plies — число полуходов в pgn) */
export const OPENINGS = [
  { id: 'italian', side: 'w', name: 'Italian Game: Classical Variation, Giuoco Pianissimo, Main Line', plies: 17, tags: ['Italian_Game_Giuoco_Pianissimo', 'Italian_Game_Classical_Variation'] },
  { id: 'ruy', side: 'w', name: 'Ruy Lopez: Closed', plies: 17, tags: ['Ruy_Lopez_Closed', 'Ruy_Lopez_Morphy_Defense'] },
  { id: 'scotch', side: 'w', name: 'Scotch Game: Classical Variation, Blackburne Attack', plies: 13, tags: ['Scotch_Game_Classical_Variation'] },
  { id: 'qgd', side: 'w', name: "Queen's Gambit Declined: Orthodox Defense, Capablanca System", plies: 18,
    tags: ['Queens_Gambit_Declined_Orthodox_Defense', 'Queens_Gambit_Declined_Normal_Defense', 'Queens_Gambit_Declined_Modern_Variation', 'Queens_Gambit_Declined_Queens_Knight_Variation', 'Queens_Gambit_Declined_Three_Knights_Variation'] },
  { id: 'kga', side: 'w', name: "King's Gambit Accepted: Abbazia Defense, Main Line", plies: 14, tags: ['Kings_Gambit_Accepted_Abbazia_Defense', 'Kings_Gambit_Accepted_Modern_Defense'] },
  { id: 'sicilian', side: 'b', name: 'Sicilian Defense: Najdorf Variation, Opocensky Variation, Traditional Line', plies: 16, tags: ['Sicilian_Defense_Najdorf_Variation'] },
  { id: 'french', side: 'b', name: 'French Defense: Advance Variation, Main Line', plies: 11, tags: ['French_Defense_Advance_Variation'] },
  { id: 'caro', side: 'b', name: 'Caro-Kann Defense: Classical Variation, Spassky Variation', plies: 15, tags: ['Caro-Kann_Defense_Classical_Variation'] },
  { id: 'twoknights', side: 'b', name: "Italian Game: Two Knights Defense, Modern Bishop's Opening", plies: 10, tags: ['Italian_Game_Two_Knights_Defense'] },
  { id: 'london', side: 'w', name: "Queen's Pawn Game: London System", plies: 11, tags: ['Queens_Pawn_Game_London_System', 'London_System'] },
  { id: 'scandi', side: 'b', name: 'Scandinavian Defense: Classical Variation', plies: 10, tags: ['Scandinavian_Defense_Main_Line', 'Scandinavian_Defense_Mieses-Kotroc_Variation'] },
  { id: 'slav', side: 'b', name: 'Slav Defense: Czech Variation, Classical System, Main Line', plies: 17, tags: ['Slav_Defense_Czech_Variation'] },
];
const PER = 10, MIN_POPULARITY = 80, MIN_PLAYS = 300, MAX_RATING = 1799, MAX_PLIES = 8;
const ID_RE = /^[A-Za-z0-9]{1,16}$/;

const sanList = (pgn) => pgn.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
export function lineFrom(rows, o) {
  const hit = rows.filter((r) => r.name === o.name && sanList(r.pgn).length === o.plies);
  if (hit.length !== 1) throw new Error(`${o.id}: в базе ${hit.length} строк «${o.name}» на ${o.plies} полуходов`);
  const r = hit[0], san = sanList(r.pgn), g = new Chess(), uci = [];
  for (const m of san) { const mv = g.move(m); uci.push(mv.from + mv.to + (mv.promotion || '')); }
  return { eco: r.eco, name: r.name, pgn: r.pgn, san, uci };
}
export function readTsv(dir) {
  const rows = [];
  for (const f of ['a', 'b', 'c', 'd', 'e']) {
    const lines = fs.readFileSync(path.join(dir, f + '.tsv'), 'utf8').split('\n');
    for (const l of lines.slice(1)) { if (!l.trim()) continue; const [eco, name, pgn] = l.split('\t'); rows.push({ eco, name, pgn }); }
  }
  return rows;
}

async function puzzlesFor(src) {
  const want = new Map();   // метка → [индексы дебютов]
  OPENINGS.forEach((o, i) => o.tags.forEach((t) => { if (!want.has(t)) want.set(t, []); want.get(t).push(i); }));
  const bins = OPENINGS.map(() => []);
  let input = fs.createReadStream(src);
  if (src.endsWith('.zst')) input = input.pipe(zlib.createZstdDecompress());
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  let header = true;
  for await (const line of rl) {
    if (header) { header = false; continue; }
    // PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
    const f = line.split(',');
    const [id, fen, moves] = f, rating = +f[3], pop = +f[5], plays = +f[6], themes = f[7] || '', tags = (f[9] || '').split(' ');
    if (pop < MIN_POPULARITY || plays < MIN_PLAYS || rating > MAX_RATING || !ID_RE.test(id)) continue;
    const plies = moves.split(' ').length;
    if (plies < 2 || Math.ceil((plies - 1) / 2) > MAX_PLIES / 2 || /underPromotion/.test(themes)) continue;
    const solver = fen.split(' ')[1] === 'w' ? 'b' : 'w';
    const seen = new Set();
    tags.forEach((t) => (want.get(t) || []).forEach((i) => {
      if (seen.has(i)) return; seen.add(i);
      bins[i].push({ id, fen, moves, rating, pop, plays, mine: solver === OPENINGS[i].side, tagRank: OPENINGS[i].tags.indexOf(t) });
    }));
  }
  return bins.map((b) => {
    b.sort((x, y) => (y.mine - x.mine) || (x.tagRank - y.tagRank) || (y.pop - x.pop) || (y.plays - x.plays));
    return b.slice(0, PER).sort((x, y) => x.rating - y.rating).map((p) => [p.id, p.fen, p.moves, p.rating]);
  });
}

async function main() {
  const [dir, src, out = 'openings/index.json'] = process.argv.slice(2);
  if (!dir || !src) { console.error('node scripts/build_openings.js <папка a–e.tsv> <lichess_db_puzzle.csv.zst> [вывод]'); process.exit(2); }
  const rows = readTsv(dir);
  const lines = OPENINGS.map((o) => lineFrom(rows, o));
  const pz = await puzzlesFor(src);
  const openings = OPENINGS.map((o, i) => ({ id: o.id, side: o.side, ...lines[i], puzzles: pz[i] }));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ source: 'github.com/lichess-org/chess-openings, database.lichess.org', license: 'CC0', openings }) + '\n');
  openings.forEach((o) => console.log(`${o.id.padEnd(11)} ${o.eco} ${String(o.san.length).padStart(2)} полух. · задач ${o.puzzles.length} · ${o.name}`));
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) main();
