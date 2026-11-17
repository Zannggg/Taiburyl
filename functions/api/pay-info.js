// GET /api/pay-info — номер Kaspi для страницы /pricing. Берётся из переменной окружения KASPI_PHONE (не секрет,
// задаётся в Cloudflare Pages → Settings → Variables). Нет переменной — null, страница предлагает уточнить номер в WhatsApp.
import { json, route } from '../_lib/http.js';
import { paywallOn } from '../_lib/subs.js';

export const onRequest = route({
  async GET(ctx) {
    const phone = String((ctx.env && ctx.env.KASPI_PHONE) || '').trim().slice(0, 40) || null;
    return json({ kaspi_phone: phone, paywall: paywallOn(ctx.env) });
  },
});
