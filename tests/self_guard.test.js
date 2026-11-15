// До миграции 0007: код не трогает новые столбцы, регистрация «для себя» отвечает 503 NOT_AVAILABLE.
// Фейковая D1 без столбцов self_learner / is_self, запросы записываются.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../functions/_lib/db.js';
import { onRequest as register } from '../functions/api/auth/register.js';

function fakeD1(log) {
  return {
    prepare(sql) {
      log.push(sql);
      const st = {
        bind: () => st,
        first: async () => (/FROM users/.test(sql) && !/pragma/.test(sql) ? null : { n: 0, count: 1, expires_at: 0 }),
        all: async () => ({ results: [] }),
        run: async () => ({ meta: { changes: 0 } }),
      };
      return st;
    },
    batch: async () => [],
  };
}

test('без 0007: selfReady = false, списки детей и лимит не обращаются к is_self', async () => {
  const log = [];
  const db = createDb(fakeD1(log));
  assert.equal(await db.selfReady(), false);
  await db.countChildren('u1');
  await db.listChildrenVisible('u1');
  assert.ok(!log.some((s) => /is_self\s*=/.test(s)), log.join('\n'));
});

test('без 0007: регистрация «для себя» — 503 NOT_AVAILABLE', async () => {
  const log = [];
  const env = { DB: fakeD1(log) };
  const request = new Request('https://taiburyl.test/api/auth/register', {
    method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.1' },
    body: JSON.stringify({ email: 'self@example.com', password: 'Pa55word-long', role: 'self', lang: 'kk', consent_version: '2026-11-v5', adult_confirmed: true }),
  });
  const res = await register({ request, env, params: {}, waitUntil() {} });
  const body = await res.json();
  assert.equal(res.status, 503, JSON.stringify(body));
  assert.equal(body.error.code, 'NOT_AVAILABLE');
  assert.ok(!log.some((s) => /INSERT INTO users/.test(s)), 'пользователь не создан');
});
