// GET /api/pay-info — онлайн-оплата пока не принимается (тарифы включает администратор вручную в /admin).
// Номер для перевода больше не отдаётся; переменная KASPI_PHONE не читается.
import { json, route } from '../_lib/http.js';

export const onRequest = route({
  async GET() {
    return json({ enabled: false });
  },
});
