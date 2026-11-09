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

// Ключ группы/семьи: TAY-XXXX-XXXX-XXXX, 12 случайных знаков из 31 (≈ 59 бит). В базе только sha256 нормализованного ключа.
export const KEY_PREFIX = 'TAY';
export function generateKey() {
  const c = generateCode(12);
  return `${KEY_PREFIX}-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8)}`;
}
// «tay-abcd efgh-jk23» → «TAYABCDEFGHJK23»; всё, что не похоже на ключ, → ''
export function normalizeKey(v) {
  const k = normalizeCode(v);
  return k.length === 15 && k.startsWith(KEY_PREFIX) && [...k.slice(3)].every((ch) => CODE_ALPHABET.includes(ch)) ? k : '';
}

export function formatAccessCode(code) {
  return code.match(/.{1,4}/g).join('-');
}
