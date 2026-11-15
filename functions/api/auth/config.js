import { json, route } from '../../_lib/http.js';
import { googleConfig } from '../../_lib/google.js';

// Что включено на этом окружении. Сайт спрашивает только на экранах для взрослых (гость без запроса к /api).
// google: true — заданы GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET; без них кнопку «Google арқылы кіру» не показываем.
export const configBody = (env) => ({ google: !!googleConfig(env) });

export const onRequest = route({
  async GET(ctx) {
    return json(configBody(ctx.env), 200, { 'cache-control': 'no-store' });
  },
});
