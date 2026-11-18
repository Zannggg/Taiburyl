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

/* Линии — не короче 6 полных ходов (12 полуходов). Исключения: london (в базе нет строки длиннее 11 полуходов) и старые scandi, twoknights,
   french — их линии не меняем: «Үйренілді» и расписание повторов у пользователей привязаны к линии (смена = сброс повторений).
   порядок = порядок на экране. name + plies однозначно задают строку базы (plies — число полуходов в pgn) */
export const OPENINGS = [
  // lvl: 1 — бастауыш, 2 — орта, 3 — күрделі. На экране: сначала за белых, потом за чёрных, внутри — по lvl (порядок здесь = порядок на экране)
  { id: 'london', side: 'w', lvl: 1, name: "Queen's Pawn Game: London System", plies: 11, tags: ['Queens_Pawn_Game_London_System', 'London_System'] },
  { id: 'italian', side: 'w', lvl: 1, name: 'Italian Game: Classical Variation, Giuoco Pianissimo, Main Line', plies: 17, tags: ['Italian_Game_Giuoco_Pianissimo', 'Italian_Game_Classical_Variation'] },
  { id: 'scotch', side: 'w', lvl: 1, name: 'Scotch Game: Classical Variation, Blackburne Attack', plies: 13, tags: ['Scotch_Game_Classical_Variation'] },
  { id: 'fourknights', side: 'w', lvl: 1, name: 'Four Knights Game: Scotch Variation Accepted, Main Line', plies: 17, tags: ['Four_Knights_Game_Scotch_Variation_Accepted', 'Four_Knights_Game_Scotch_Variation'] },
  { id: 'vienna', side: 'w', lvl: 2, name: 'Vienna Game: Vienna Gambit, Wurzburger Trap', plies: 15, tags: ['Vienna_Game_Vienna_Gambit', 'Vienna_Game'] },
  { id: 'ruy', side: 'w', lvl: 2, name: 'Ruy Lopez: Closed', plies: 17, tags: ['Ruy_Lopez_Closed', 'Ruy_Lopez_Morphy_Defense'] },
  { id: 'qgd', side: 'w', lvl: 2, name: "Queen's Gambit Declined: Orthodox Defense, Capablanca System", plies: 18,
    tags: ['Queens_Gambit_Declined_Orthodox_Defense', 'Queens_Gambit_Declined_Normal_Defense', 'Queens_Gambit_Declined_Modern_Variation', 'Queens_Gambit_Declined_Queens_Knight_Variation', 'Queens_Gambit_Declined_Three_Knights_Variation'] },
  { id: 'evans', side: 'w', lvl: 2, name: 'Italian Game: Evans Gambit, Morphy Attack', plies: 17, tags: ['Italian_Game_Evans_Gambit'] },
  { id: 'kga', side: 'w', lvl: 2, name: "King's Gambit Accepted: Abbazia Defense, Main Line", plies: 14, tags: ['Kings_Gambit_Accepted_Abbazia_Defense', 'Kings_Gambit_Accepted_Modern_Defense'] },
  { id: 'english', side: 'w', lvl: 2, name: "English Opening: King's English Variation, Four Knights Variation, Fianchetto Line, with Nb6", plies: 12,
    tags: ['English_Opening_Kings_English_Variation_Four_Knights_Variation', 'English_Opening_Kings_English_Variation'] },
  { id: 'catalan', side: 'w', lvl: 3, name: 'Catalan Opening: Open Defense, Alekhine Variation', plies: 13, tags: ['Catalan_Opening_Open_Defense', 'Catalan_Opening'] },
  { id: 'scandi', side: 'b', lvl: 1, name: 'Scandinavian Defense: Classical Variation', plies: 10, tags: ['Scandinavian_Defense_Main_Line', 'Scandinavian_Defense_Mieses-Kotroc_Variation'] },
  { id: 'caro', side: 'b', lvl: 1, name: 'Caro-Kann Defense: Classical Variation, Spassky Variation', plies: 15, tags: ['Caro-Kann_Defense_Classical_Variation'] },
  { id: 'french', side: 'b', lvl: 1, name: 'French Defense: Advance Variation, Main Line', plies: 11, tags: ['French_Defense_Advance_Variation'] },
  { id: 'twoknights', side: 'b', lvl: 1, name: "Italian Game: Two Knights Defense, Modern Bishop's Opening", plies: 10, tags: ['Italian_Game_Two_Knights_Defense'] },
  { id: 'petrov', side: 'b', lvl: 1, name: "Petrov's Defense: Classical Attack, Chigorin Variation, Main Line", plies: 17, tags: ['Petrovs_Defense_Classical_Attack', 'Russian_Game_Classical_Attack'] },
  { id: 'qga', side: 'b', lvl: 2, name: "Queen's Gambit Accepted: Classical Defense, Main Line", plies: 12, tags: ['Queens_Gambit_Accepted_Classical_Defense', 'Queens_Gambit_Accepted'] },
  { id: 'slav', side: 'b', lvl: 2, name: 'Slav Defense: Czech Variation, Classical System, Main Line', plies: 17, tags: ['Slav_Defense_Czech_Variation'] },
  { id: 'sicilian', side: 'b', lvl: 2, name: 'Sicilian Defense: Najdorf Variation, Opocensky Variation, Traditional Line', plies: 16, tags: ['Sicilian_Defense_Najdorf_Variation'] },
  { id: 'berlin', side: 'b', lvl: 2, name: "Ruy Lopez: Berlin Defense, l'Hermet Variation, Berlin Wall Defense", plies: 16, tags: ['Ruy_Lopez_Berlin_Defense'] },
  { id: 'pirc', side: 'b', lvl: 2, name: 'Pirc Defense: Classical Variation, Quiet System, Czech Defense', plies: 12, tags: ['Pirc_Defense_Classical_Variation', 'Pirc_Defense'] },
  { id: 'dutch', side: 'b', lvl: 2, name: 'Dutch Defense: Stonewall Variation', plies: 15, tags: ['Dutch_Defense_Stonewall_Variation', 'Dutch_Defense_Classical_Variation'] },
  { id: 'kid', side: 'b', lvl: 3, name: "King's Indian Defense: Orthodox Variation, Classical System, Traditional Line", plies: 20, tags: ['Kings_Indian_Defense_Orthodox_Variation'] },
  { id: 'nimzo', side: 'b', lvl: 3, name: 'Nimzo-Indian Defense: Normal Variation, Bernstein Defense', plies: 19, tags: ['Nimzo-Indian_Defense_Normal_Variation'] },
  { id: 'grunfeld', side: 'b', lvl: 3, name: 'Grünfeld Defense: Exchange Variation, Spassky Variation', plies: 16, tags: ['Grunfeld_Defense_Exchange_Variation'] },
  { id: 'dragon', side: 'b', lvl: 3, name: 'Sicilian Defense: Dragon Variation, Yugoslav Attack, Main Line', plies: 18, tags: ['Sicilian_Defense_Dragon_Variation'] },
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
  const openings = OPENINGS.map((o, i) => ({ id: o.id, side: o.side, lvl: o.lvl, ...lines[i], puzzles: pz[i] }));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ source: 'github.com/lichess-org/chess-openings, database.lichess.org', license: 'CC0', openings }) + '\n');
  openings.forEach((o) => console.log(`${o.id.padEnd(11)} ${o.eco} ${String(o.san.length).padStart(2)} полух. · задач ${o.puzzles.length} · ${o.name}`));
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) main();
