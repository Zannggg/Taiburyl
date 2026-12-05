// /c/<slug> — челлендж «Жылдам» (например /c/narxoz на демо-дне).
// Обычно — переход в приложение /?c=<slug> (там вступление: ник + «18 жастамын», игра, таблица).
// ?screen=1 — страница для большого монитора (cscreen.html): крупный топ-10, QR на /c/<slug>, автообновление; адрес не меняется.
import { SLUG_RE } from '../_lib/hype.js';

export async function onRequest({ request, env, params }) {
  const url = new URL(request.url);
  const slug = String(params.slug || '').toLowerCase();
  if (!SLUG_RE.test(slug)) return Response.redirect(new URL('/', url).toString(), 302);
  if (url.searchParams.get('screen') === '1') {
    const page = await env.ASSETS.fetch(new URL('/cscreen', url), { method: request.method === 'HEAD' ? 'HEAD' : 'GET' });
    const res = new Response(page.body, page);
    res.headers.set('cache-control', 'no-cache');
    return res;
  }
  const to = new URL('/', url);
  to.searchParams.set('c', slug);
  const lang = url.searchParams.get('lang');
  if (lang === 'ru' || lang === 'kk') to.searchParams.set('lang', lang);
  return new Response(null, { status: 302, headers: { location: to.pathname + to.search, 'cache-control': 'no-store' } });
}
