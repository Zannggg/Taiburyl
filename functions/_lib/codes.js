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
