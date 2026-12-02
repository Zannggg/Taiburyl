// Метки источников рекламы (?src=…). Разрешены латиница, цифры и дефис, длина 1–32; храним в нижнем регистре.
export const SRC_RE = /^[A-Za-z0-9-]{1,32}$/;
export const normSrc = (s) => (typeof s === 'string' && SRC_RE.test(s) ? s.toLowerCase() : null);
export const SRC_EVENTS = { open: 'opens', solve: 'solves' };
// Не больше стольких разных меток в сутки: случайные метки не раздуют таблицу. Счётчики уже заведённых меток растут и после предела.
export const SRC_DAY_CAP = 200;
