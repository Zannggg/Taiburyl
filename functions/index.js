// GET / с ?src=<метка> (реклама: экран в Нархозе и т. п.) — вместо всего приложения сразу лёгкая страница с одной задачей
// (screen.html + screen.js, без регистрации). Адрес в строке браузера не меняется, лишнего перехода нет.
// Без src или с неверной меткой — обычный сайт (next()). Учёт «открыли / решили» делает сама страница через POST /api/src.
import { normSrc } from './_lib/src.js';

export async function onRequest({ request, env, next }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return next();
  const url = new URL(request.url);
  const src = normSrc(url.searchParams.get('src'));
  // ?src=share — ссылка из карточки результата «Жылдам»: сразу приложение (оно само откроет Жылдам и учтёт открытие)
  if (!src || src === 'share') return next();
  const page = await env.ASSETS.fetch(new URL('/screen', url), { method: request.method });
  if (!page.ok) return next();
  const res = new Response(page.body, page);
  res.headers.set('cache-control', 'no-cache');
  return res;
}
