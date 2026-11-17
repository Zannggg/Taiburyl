// Генерирует PNG-иконки и превью ссылок из знака v2 (assets/brand/mark.svg) и локальных шрифтов.
// Запуск: node scripts/build_brand.cjs   (нужен playwright из devDependencies и Chromium/Chrome)
// Результат в корне репозитория: favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png, og-image.png (kk), og-image-ru.png.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MARK = fs.readFileSync(path.join(ROOT, 'assets/brand/mark.svg'), 'utf8');
const font = (f) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, 'fonts', f)).toString('base64');
const FACES = `
@font-face{font-family:Inter;font-weight:500;src:url(${font('inter-cyrillic-500-normal.woff2')});unicode-range:U+0400-045F,U+0490-0491,U+04B0-04B1}
@font-face{font-family:Inter;font-weight:500;src:url(${font('inter-cyrillic-ext-500-normal.woff2')});unicode-range:U+0460-052F}
@font-face{font-family:Inter;font-weight:500;src:url(${font('inter-latin-500-normal.woff2')});unicode-range:U+0000-00FF,U+2000-206F}
@font-face{font-family:Inter;font-weight:800;src:url(${font('inter-cyrillic-800-normal.woff2')});unicode-range:U+0400-045F,U+0490-0491,U+04B0-04B1}
@font-face{font-family:Inter;font-weight:800;src:url(${font('inter-cyrillic-ext-800-normal.woff2')});unicode-range:U+0460-052F}
@font-face{font-family:Inter;font-weight:800;src:url(${font('inter-latin-800-normal.woff2')});unicode-range:U+0000-00FF,U+2000-206F}
@font-face{font-family:"PT Serif";font-style:italic;src:url(${font('pt-serif-cyrillic-400-italic.woff2')});unicode-range:U+0400-045F,U+0490-0491,U+04B0-04B1}
@font-face{font-family:"PT Serif";font-style:italic;src:url(${font('pt-serif-cyrillic-ext-400-italic.woff2')});unicode-range:U+0460-052F}`;

// доска-декор справа: позиция задачи с лендинга (вилка конём), без фигур — только клетки и подсветка
function boardSVG() {
  let s = '';
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const dark = (c + (8 - r)) % 2 === 1;
    s += `<rect x="${c * 60}" y="${r * 60}" width="60" height="60" fill="${dark ? '#B9A27A' : '#EDE6D6'}"/>`;
  }
  // подсветка хода g3 → f5
  s += `<rect x="${6 * 60}" y="${5 * 60}" width="60" height="60" fill="rgba(212,154,30,.45)"/><rect x="${5 * 60}" y="${3 * 60}" width="60" height="60" fill="rgba(212,154,30,.45)"/>`;
  return `<svg viewBox="0 0 480 480" width="480" height="480">${s}</svg>`;
}

function ogHTML(lang) {
  const kk = lang === 'kk';
  const title = kk ? 'Шахматты қазақша <em>үйрен</em>' : 'Учи шахматы <em>на казахском</em>';
  const sub = kk ? '2800+ есеп · дебюттер · деңгей тесті' : '2800+ задач · дебюты · тест уровня';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FACES}
  html,body{margin:0;width:1200px;height:630px;background:#F7F6F2;overflow:hidden}
  .w{position:relative;width:1200px;height:630px;font-family:Inter;color:#141414}
  .brand{position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:18px}
  .brand svg{width:72px;height:72px}
  .brand b{font:800 40px Inter;letter-spacing:-1px}
  h1{position:absolute;left:72px;top:206px;width:640px;margin:0;font:800 78px/1.02 Inter;letter-spacing:-2.6px}
  h1 em{font:italic 400 80px/1 "PT Serif";letter-spacing:-1px}
  p{position:absolute;left:72px;top:448px;margin:0;font:500 28px Inter;color:#5E5A52}
  .url{position:absolute;left:72px;bottom:60px;font:800 26px Inter;letter-spacing:-.4px}
  .line{position:absolute;left:72px;bottom:104px;width:96px;height:4px;background:#D49A1E;border-radius:2px}
  .board{position:absolute;right:-60px;top:75px;transform:rotate(-4deg);border-radius:22px;overflow:hidden;box-shadow:0 2px 4px rgba(20,20,20,.06),0 24px 60px rgba(20,20,20,.14)}
  .board svg{display:block}
  </style></head><body><div class="w">
  <div class="brand">${MARK}<b>Taiburyl</b></div>
  <h1>${title}</h1><p>${sub}</p><div class="line"></div><div class="url">taiburyl.com</div>
  <div class="board">${boardSVG()}</div></div></body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const [file, size, pad] of [['favicon-32.png', 32, 0], ['apple-touch-icon.png', 180, 0], ['icon-192.png', 192, 0], ['icon-512.png', 512, 0]]) {
    await page.setViewportSize({ width: size, height: size });
    // apple-touch-icon и PWA: квадрат без скругления (система скругляет сама), знак на весь размер
    const svg = file === 'favicon-32.png' ? MARK : MARK.replace('rx="16"', 'rx="0"');
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(ROOT, file), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    void pad;
  }
  await page.setViewportSize({ width: 1200, height: 630 });
  for (const [lang, file] of [['kk', 'og-image.png'], ['ru', 'og-image-ru.png']]) {
    await page.setContent(ogHTML(lang));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(ROOT, file) });
  }
  await browser.close();
  console.log('ok');
})();
