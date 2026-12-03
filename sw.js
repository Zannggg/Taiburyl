/* Тайбурыл не использует сервис-воркер. Этот файл — «выключатель» на случай, если в каком-то браузере остался
   старый воркер (/sw.js или /service-worker.js): браузер при открытии сайта проверяет его адрес, видит новую версию,
   ставит её сразу (skipWaiting), берёт открытые вкладки (clients.claim), стирает все кэши, снимает регистрацию
   и перезагружает вкладки — дальше сайт идёт напрямую из сети, как у всех. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    await self.clients.claim();
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
    const list = await self.clients.matchAll({ type: 'window' });
    await Promise.all(list.map((c) => c.navigate(c.url).catch(() => {})));
  })());
});
/* пока воркер ещё жив — ничего не перехватывает: все запросы идут в сеть */
