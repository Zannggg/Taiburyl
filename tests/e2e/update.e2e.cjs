/* Новая версия сайта подхватывается сама, без сброса данных сайта.
   Сервер теста ведёт себя как Cloudflare у taiburyl.com: HTML — no-cache, js/css — «max-age=14400» (так их отдаёт зона,
   поверх _headers). Сборка подменяется «на лету» (старый деплой → новый), браузер тот же.
   1) контроль: без меток ?v= после перезагрузки остаётся старый app.js из кэша (так было до исправления);
   2) с метками (deploy.sh → scripts/stamp_build.mjs) после перезагрузки — новый app.js;
   3) у браузера стоит старый cache-first сервис-воркер: пока на сервере старый sw.js — сайт застрял на старой версии;
      новый sw.js (выключатель) → после одной перезагрузки новая версия, воркер снят, кэши пусты.
   Запуск: sh deploy.sh && node tests/e2e/update.e2e.cjs   (берёт готовую папку deploy/, сервер поднимает сам) */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const DEPLOY = path.join(ROOT, 'deploy');
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg' };

/* сборка-вариант: копия deploy/ с меткой версии в app.js; stamp — пересчитать ?v=, иначе убрать метки совсем */
function build(tag, { stamp, sw }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `tb-${tag}-`));
  fs.cpSync(DEPLOY, dir, { recursive: true });
  fs.appendFileSync(path.join(dir, 'app.js'), `\n;window.__TB_V=${JSON.stringify(tag)};\n`);
  const pages = fs.readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => path.join(dir, f));
  if (stamp) execFileSync('node', [path.join(ROOT, 'scripts', 'stamp_build.mjs'), dir]);
  else pages.forEach((p) => fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/\?v=[0-9a-f]+/g, '')));
  if (sw === 'old') {   /* «старый» сайт с воркером: регистрирует /sw.js, тот отдаёт всё из своего кэша */
    fs.writeFileSync(path.join(dir, 'sw.js'), `const C='tb-old';self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.open(C).then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(x=>{if(x.ok)c.put(e.request,x.clone());return x;}))));});`);
    const idx = path.join(dir, 'index.html');
    fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace('</body>', `<script>navigator.serviceWorker.register('/sw.js');</script></body>`));
  }
  return dir;
}

let cur = null;
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  let f = path.join(cur, p);
  if (!f.startsWith(cur)) { res.writeHead(403); res.end(); return; }
  if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const ext = path.extname(f);
  const cc = ext === '.html' ? 'no-cache' : path.basename(f) === 'sw.js' ? 'no-cache, no-store' : ['.js', '.css'].includes(ext) ? 'max-age=14400' : 'max-age=3600';
  res.writeHead(200, { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': cc });
  res.end(fs.readFileSync(f));
});

(async () => {
  assert.ok(fs.existsSync(path.join(DEPLOY, 'index.html')), 'нет deploy/: сначала sh deploy.sh');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const dirs = [];
  const B = (tag, o) => { const d = build(tag, o); dirs.push(d); return d; };
  const mk = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript(() => { localStorage.setItem('tb-intro', '1'); localStorage.setItem('tb-tut', '1'); });
    return [ctx, await ctx.newPage()];
  };
  const ver = async (p) => { for (let i = 0; i < 50; i++) { try { const v = await p.evaluate(() => window.__TB_V || null); if (v) return v; } catch (e) { /* перезагрузка */ } await p.waitForTimeout(100); } return null; };
  const appReqs = (p) => { const a = []; p.on('request', (r) => { if (/\/app\.js/.test(r.url())) a.push(r.url()); }); return a; };

  try {
    /* 1. контроль: без меток зона Cloudflare держит старый app.js */
    {
      const [ctx, p] = await mk();
      cur = B('old', { stamp: false });
      await p.goto(BASE + '/'); assert.equal(await ver(p), 'old');
      cur = B('new', { stamp: false });
      await p.reload(); assert.equal(await ver(p), 'old', 'эмуляция кэша не сработала');
      ok('контроль: без ?v= после деплоя и перезагрузки остаётся старый app.js (как было в Safari)');
      await ctx.close();
    }
    /* 2. с метками */
    {
      const [ctx, p] = await mk(); const reqs = appReqs(p);
      cur = B('old', { stamp: true });
      await p.goto(BASE + '/'); assert.equal(await ver(p), 'old');
      await p.reload(); assert.equal(await ver(p), 'old', 'без деплоя версия та же');
      cur = B('new', { stamp: true });
      await p.reload(); assert.equal(await ver(p), 'new');
      const vs = [...new Set(reqs.map((u) => new URL(u).search))];
      assert.equal(vs.length, 2, `адреса app.js: ${vs}`); assert.ok(vs.every((s) => /^\?v=[0-9a-f]{10}$/.test(s)));
      ok('с ?v=<хеш>: после деплоя одна перезагрузка — новый app.js, адрес сменился');
      await ctx.close();
    }
    /* 3. старый сервис-воркер */
    {
      const [ctx, p] = await mk();
      cur = B('old', { stamp: true, sw: 'old' });
      await p.goto(BASE + '/');
      await p.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true), null, { timeout: 10000 });
      await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
      assert.equal(await ver(p), 'old');
      const stuck = B('new', { stamp: true }); fs.copyFileSync(path.join(cur, 'sw.js'), path.join(stuck, 'sw.js')); cur = stuck;
      await p.reload(); assert.equal(await ver(p), 'old');
      ok('старый cache-first воркер: пока на сервере его sw.js, после деплоя виден старый сайт');

      cur = B('new2', { stamp: true });
      assert.match(fs.readFileSync(path.join(cur, 'sw.js'), 'utf8'), /registration\.unregister/);
      await p.reload();
      let v = null; for (let i = 0; i < 40 && v !== 'new2'; i++) { v = await ver(p); if (v !== 'new2') await p.waitForTimeout(250); }
      assert.equal(v, 'new2', 'после перезагрузки новая версия');
      const st = await p.evaluate(async () => ({ regs: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).length, ctrl: !!navigator.serviceWorker.controller }));
      assert.deepEqual(st, { regs: 0, caches: 0, ctrl: false });
      await p.reload(); assert.equal(await ver(p), 'new2');
      ok('новый sw.js-выключатель: после перезагрузки новая версия, воркер снят, кэши стёрты');
      await ctx.close();
    }
  } finally {
    await browser.close(); server.close();
    dirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true }));
  }
})().catch((e) => { console.error(e); process.exit(1); });
