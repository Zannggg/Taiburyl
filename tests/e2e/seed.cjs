/* Прежний кабинет по ключу для e2e: через API они больше не создаются (POST /api/space → 410),
   поэтому кладём его прямо в локальную D1 сервера e2e (--persist-to .e2e-state; другой путь — E2E_STATE).
   → { key, space } — та же форма, что отдавал прежний POST /api/space. */
const { join } = require('node:path');
const ROOT = join(__dirname, '..', '..');
async function seedSpace(type = 'group', name = 'Шахмат клубы', track = 'tales') {
  const h = await import('../helpers.js');
  return h.seedSpace(type, name, track, process.env.E2E_STATE || join(ROOT, '.e2e-state'));
}
module.exports = { seedSpace };
