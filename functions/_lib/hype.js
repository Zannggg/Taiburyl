// «Жылдам» (Puzzle Rush), задача дня, ники для таблиц лидеров. Чистая логика без SQL (SQL — functions/_lib/db.js).
import { ApiError } from './http.js';
import { sha256Hex } from './crypto.js';
// время Алматы — как в subs.js (тот импортирует plans.json, а этот модуль проверяется и в Node без сборки)
const DAY = 86400, ALMATY = 5 * 3600;
const almatyDay = (t) => Math.floor((t + ALMATY) / DAY);
const almatyDate = (day) => new Date(day * DAY * 1000).toISOString().slice(0, 10);
import { RUSH_POOL_RAW } from './rushpool.js';

// ---------- пул и последовательность задач ----------
export const RUSH_POOL = RUSH_POOL_RAW.split(',').map((s) => { const i = s.lastIndexOf(':'); return [s.slice(0, i), +s.slice(i + 1)]; });
const POOL_IDS = new Set(RUSH_POOL.map((p) => p[0]));
export const MODES = { 3: { sec: 180, len: 70 }, 5: { sec: 300, len: 110 } };
export const MAX_ERRORS = 3;
export const GRACE_SEC = 15;            // сеть и анимация последнего хода
export const MIN_SEC_PER_SOLVE = 1.2;   // быстрее не решить даже мат в 1 ход
export const RUSH_START_RATING = 600, RUSH_STEP = 40, RUSH_WINDOW = 80;

// детерминированный генератор (mulberry32): одна и та же последовательность на сервере при старте и при проверке
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// задачи по нарастающей: k-я — случайная из ещё не взятых с рейтингом в окне ±RUSH_WINDOW вокруг 600 + 40·k (не выше потолка пула)
export function rushSequence(seed, len) {
  const r = rng(seed), used = new Set(), out = [];
  const top = RUSH_POOL[RUSH_POOL.length - 1][1];
  for (let k = 0; k < len; k++) {
    const target = Math.min(top - 30, RUSH_START_RATING + RUSH_STEP * k);
    let cand = RUSH_POOL.filter((p) => !used.has(p[0]) && Math.abs(p[1] - target) <= RUSH_WINDOW);
    if (!cand.length) cand = RUSH_POOL.filter((p) => !used.has(p[0])).sort((a, b) => Math.abs(a[1] - target) - Math.abs(b[1] - target)).slice(0, 5);
    const p = cand[Math.floor(r() * cand.length)];
    used.add(p[0]); out.push(p[0]);
  }
  return out;
}

// очки с комбо: подряд верных 1–2 → ×1, 3–5 → ×2, 6 и больше → ×3 (ошибка обнуляет серию)
export const comboMult = (streak) => (streak >= 6 ? 3 : streak >= 3 ? 2 : 1);
export function scoreOf(results) {
  let s = 0, c = 0, solved = 0, errors = 0;
  for (const ok of results) {
    if (ok) { c++; solved++; s += comboMult(c); } else { c = 0; errors++; }
  }
  return { score: s, solved, errors };
}

// итог партии: results — массив 0/1 по выданной последовательности с начала; проверка времени, числа ошибок и темпа
export function checkRun(run, results, now) {
  const mode = MODES[run.mode];
  if (!mode) throw new ApiError(400, 'BAD_REQUEST', { field: 'mode' });
  if (!Array.isArray(results) || results.length > mode.len || results.some((x) => x !== 0 && x !== 1)) throw new ApiError(400, 'BAD_REQUEST', { field: 'results' });
  const elapsed = now - run.started_at;
  if (elapsed > mode.sec + GRACE_SEC) throw new ApiError(409, 'RUN_EXPIRED');
  const r = scoreOf(results);
  if (r.errors > MAX_ERRORS) throw new ApiError(400, 'BAD_REQUEST', { field: 'results' });
  if (r.errors === MAX_ERRORS && results[results.length - 1] !== 0) throw new ApiError(400, 'BAD_REQUEST', { field: 'results' });   // после 3-й ошибки игра окончена
  if (r.solved > Math.max(1, Math.ceil((elapsed + 2) / MIN_SEC_PER_SOLVE))) throw new ApiError(400, 'TOO_FAST');
  return r;
}

// ---------- устройство: случайный id из localStorage → только солёный хеш (как ключи лимитов, RATE_SALT) ----------
export const DEVICE_RE = /^[A-Za-z0-9-]{16,64}$/;
export async function deviceHash(ctx, device) {
  if (typeof device !== 'string' || !DEVICE_RE.test(device)) throw new ApiError(400, 'BAD_REQUEST', { field: 'device' });
  return sha256Hex(`${(ctx.env && ctx.env.RATE_SALT) || ''}dev:${device}`);
}

// ---------- время: сутки и неделя по Алматы ----------
export const dayStr = (t) => almatyDate(almatyDay(t));
export function weekStart(t) {   // начало недели (понедельник 00:00 по Алматы), unix
  const d = almatyDay(t), dow = (d + 3) % 7;   // 1970-01-01 — четверг → (d+3)%7: 0 = понедельник
  return (d - dow) * DAY - ALMATY;
}

// ---------- задача дня: одна для всех, средняя сложность ----------
const DAILY = RUSH_POOL.filter((p) => p[1] >= 800 && p[1] <= 1400);
export function dailyId(day) {
  let h = 2166136261;
  for (const ch of `daily:${day}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return DAILY[(h >>> 0) % DAILY.length][0];
}
export const inPool = (id) => POOL_IDS.has(id);

// ---------- ники: генерация, нормализация, фильтр мата и оскорблений (kk / ru / en) ----------
export const NICK_WORDS = ['Сұңқар', 'Барыс', 'Қыран', 'Тұлпар', 'Бүркіт', 'Арлан', 'Құлан', 'Арқар', 'Тарлан', 'Жұлдыз', 'Шолпан', 'Самал', 'Боран', 'Алтай', 'Ертіс', 'Ақбөкен', 'Сарыарқа', 'Көкжал', 'Тайбурыл', 'Ақсұңқар'];
export const genNick = (rand = Math.random) => `${NICK_WORDS[Math.floor(rand() * NICK_WORDS.length)]}-${1 + Math.floor(rand() * 99)}`;
export const NICK_RE = /^[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?$/u;

// похожие буквы и «лит-спик» сворачиваются в один вид (латиница), разделители убираются
const FOLD = {
  а: 'a', ә: 'a', б: 'b', в: 'b', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', і: 'i', к: 'k', қ: 'k', л: 'l', м: 'm', н: 'h', ң: 'h',
  о: 'o', ө: 'o', п: 'p', р: 'p', с: 'c', т: 't', у: 'y', ұ: 'y', ү: 'y', ф: 'f', х: 'x', һ: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '6': 'b', '7': 't', '8': 'b', '@': 'a', $: 's', '!': 'i', '|': 'i',
};
// латиница: n→h и u→y и s→c и r→p, чтобы «xyй», «xuй», «hui» и т. п. совпали с одним корнем
const LAT = { n: 'h', u: 'y', s: 'c', r: 'p', w: 'b', v: 'b', q: 'k', j: 'i', l: 'i' };
export function nickSkeleton(s, dedupe = true) {
  let out = '';
  for (const ch of String(s).toLowerCase().normalize('NFKC')) {
    if (/[\s._\-–—'"`,*~+]/.test(ch)) continue;
    let c = Object.hasOwn(FOLD, ch) ? FOLD[ch] : ch;
    c = c.replace(/[a-z]/g, (x) => (Object.hasOwn(LAT, x) ? LAT[x] : x));
    out += c;
  }
  return dedupe ? out.replace(/(.)\1+/g, '$1') : out;   // «хуууй» → «хуй»
}
// корни (уже в виде nickSkeleton): мат и оскорбления ru, kk, en; плюс ненависть
const BAD_SRC = [
  // ru
  'хуй', 'хуе', 'хуё', 'хуя', 'хуи', 'пизд', 'пезд', 'ебат', 'ебан', 'ебал', 'ебло', 'ебну', 'ёбан', 'заеб', 'уеб', 'выеб', 'бляд', 'блят', 'бля', 'сука', 'суки', 'сучк',
  'мудак', 'мудил', 'гандон', 'гондон', 'пидор', 'пидар', 'педик', 'шлюх', 'залуп', 'дроч', 'манда', 'говно', 'гавно', 'дерьм', 'жопа', 'жопу', 'жоп', 'чмо', 'урод', 'дебил', 'даун',
  'хохол', 'жид', 'чурк', 'нацист', 'гитлер',
  // kk
  'қотақ', 'котак', 'сігем', 'сігу', 'сікті', 'сікт', 'аміне', 'аманды', 'жалап', 'қаншық', 'каншык', 'ақмақ', 'акмак', 'шешеңді', 'әкеңді', 'есек',
  // en
  'xuy', 'xui', 'pizd', 'blya', 'blyat', 'suka', 'eban', 'ebat', 'mudak', 'pidor', 'kotak', 'zhalap', 'kanshyk',
  'fuck', 'fuk', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'nigg', 'nigga', 'fag', 'whore', 'slut', 'asshole', 'bastard', 'nazi', 'hitler', 'porn', 'sex', 'penis', 'vagina',
];
export const BAD = [...new Set(BAD_SRC.flatMap((w) => [nickSkeleton(w), nickSkeleton(w, false)]).filter((x) => x.length >= 3))];
// проверяем 4 вида: со сжатием повторов и без, и с h → x (латинская h вместо «х»)
export const isBadNick = (s) => {
  /* число-суффикс «-42» проверяем отдельно от слова: цифры в нём — номер, а не замена букв (иначе «Тұлпар-3» → «…pape») */
  const m = /^(.*\D)-(\d{1,4})$/.exec(String(s || ''));
  if (m && !isBadNick(m[1])) return false;
  const a = nickSkeleton(s), b = nickSkeleton(s, false);
  const hx = (f) => f.replace(/(^|[^zc])h/g, '$1x');   // но не «zh» (ж) и «ch» (ч, ш)
  const forms = [a, b, hx(a), hx(b)];
  return BAD.some((w) => forms.some((f) => f.includes(w)));
};
// имя ребёнка (validate.childName): тот же список, но без замены h → x — иначе «Арсен», «Сексен», «Есенжол» (…сен → «cex») считаются матом.
// В имени только буквы, пробел, точка и дефис, поэтому подмен цифрами и знаками там нет.
export const isBadName = (s) => { const a = nickSkeleton(s), b = nickSkeleton(s, false); return BAD.some((w) => a.includes(w) || b.includes(w)); };
export const nickKey = (s) => nickSkeleton(s);

// проверка ника: 3–20 символов, только буквы, цифры, дефис (не в начале и не в конце), без мата
export function parseNick(v) {
  const n = typeof v === 'string' ? v.trim().normalize('NFC') : '';
  const len = [...n].length;
  if (len < 3 || len > 20 || !NICK_RE.test(n)) throw new ApiError(400, 'INVALID_NICK', { field: 'nick' });
  if (isBadNick(n)) throw new ApiError(400, 'BAD_NICK', { field: 'nick' });
  return n;
}

// ---------- метка челленджа ----------
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,30}[a-z0-9]$/;
export const parseSlug = (v) => { const s = typeof v === 'string' ? v.trim().toLowerCase() : ''; if (!SLUG_RE.test(s)) throw new ApiError(400, 'BAD_REQUEST', { field: 'slug' }); return s; };

// ---------- метрики /admin/stats ----------
// D1 / D7: из устройств, впервые сыгравших в день X (X не позже вчера / 7 дней назад), какая доля сыграла в день X+1 / X+7.
export function retention(runs, firsts, todayDay) {
  const days = new Map();
  for (const r of runs) {
    const d = Math.floor((r.started_at + 5 * 3600) / DAY);
    let s = days.get(r.device_hash); if (!s) days.set(r.device_hash, (s = new Set()));
    s.add(d);
  }
  const out = {};
  for (const [k, lag] of [['d1', 1], ['d7', 7]]) {
    let base = 0, back = 0;
    for (const f of firsts) {
      const d0 = Math.floor((f.first + 5 * 3600) / DAY);
      if (d0 + lag > todayDay) continue;
      base++;
      if ((days.get(f.device_hash) || new Set()).has(d0 + lag)) back++;
    }
    out[k] = { cohort: base, returned: back, pct: base ? Math.round((back * 100) / base) : null };
  }
  return out;
}

