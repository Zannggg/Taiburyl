// Генерация и нормализация кодов (join-код группы, коды доступа). Алфавит без 0/O/1/I/L.
export const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // 31 символ

export function generateCode(length) {
  const n = CODE_ALPHABET.length;
  const limit = 256 - (256 % n); // отбрасываем хвост, чтобы не было перекоса
  let out = '';
  while (out.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length * 2));
    for (const b of bytes) {
      if (b < limit && out.length < length) out += CODE_ALPHABET[b % n];
    }
  }
  return out;
}

// «abcd-efgh jk2m» → «ABCDEFGHJK2M»
export function normalizeCode(v) {
  return typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
}

export function formatAccessCode(code) {
  return code.match(/.{1,4}/g).join('-');
}

// Ключ группы/семьи: TAY-XXXX-XXXX-XXXX (12 случайных знаков из того же алфавита, ≈59 бит). В базе только хеш.
export const KEY_LEN = 12;
export function generateKey() {
  const c = generateCode(KEY_LEN);
  return `TAY-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8)}`;
}
// «tay-abcd efgh-jk2m» или «ABCDEFGHJK2M» → «ABCDEFGHJK2M»; не ключ → ''
export function normalizeKey(v) {
  let c = normalizeCode(v);
  if (c.startsWith('TAY') && c.length === 3 + KEY_LEN) c = c.slice(3);
  return c.length === KEY_LEN && [...c].every((ch) => CODE_ALPHABET.includes(ch)) ? c : '';
}
