// Имя ребёнка (политика v7): правила поля «Аты / Имя», согласие родителя / законного представителя (кто и когда),
// где имя видно (кабинет, вход по коду группы, таблица группы) и где его нет совсем (таблица недели, челлендж /c/*, режим экрана,
// карточка «Бөлісу»), удаление ребёнка / группы / кабинета удаляет имя.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { startServer, stopServer, client, register, seedSpace, makeAdmin, uniqueEmail, PASSWORD, STATE, ROOT } from './helpers.js';
import { childName } from '../functions/_lib/validate.js';
import { NAME_POLICY } from '../functions/_lib/childname.js';

before(startServer);
after(stopServer);

const sql = (q) => {
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', 'taiburyl', '--local', '--persist-to', STATE, '--json', '--command', q], { cwd: ROOT, encoding: 'utf8' });
  return JSON.parse(out.replace(/^[^[]*/, ''))[0].results;
};
const code = (f) => { try { f(); return 'ok'; } catch (e) { return e.code; } };
let devN = 0;
const device = () => `dev-${Date.now().toString(36)}-${(devN++).toString(36)}-namesxyz`;
const named = (nick) => sql(`SELECT COUNT(*) AS n FROM children WHERE nickname = '${nick.replace(/'/g, "''")}'`)[0].n;

test('правила имени: 1–20 символов, буквы (кириллица, казахские, латиница), пробел, точка, дефис; фильтр ников', () => {
  for (const ok of ['Әли Б.', 'Айгерім', 'Anna-Maria', 'Ұлжан Қ.', 'Арсен', 'Сексен', 'Есенжол', 'Ali', 'Нұр-Сұлтан', 'А']) {
    assert.equal(code(() => childName(ok)), 'ok', ok);
  }
  assert.equal(childName('  Әли   Б. ').name, 'Әли Б.', 'лишние пробелы убираются');
  for (const bad of ['', '   ', 'А'.repeat(21), 'Ali1', 'Әли_Б', 'Әли!', 'Әли..', '.Әли', 'Әли -Б', 'a@b', '😀']) {
    assert.equal(code(() => childName(bad)), 'INVALID_NAME', JSON.stringify(bad));
  }
  assert.equal(code(() => childName('хуй')), 'BAD_NAME');
  assert.equal(childName('Барыс 7').stock, true, 'ник из списка — не имя');
  assert.equal(childName('Әли Б.').stock, false);
  assert.equal(NAME_POLICY, '2026-12-v7');
  // версия политики одна на сайте, сервере и странице политики
  assert.match(readFileSync(join(ROOT, 'auth.js'), 'utf8'), /CONSENT_VERSION\s*=\s*'2026-12-v7'/);
  assert.match(readFileSync(join(ROOT, 'privacy.html'), 'utf8'), /2026-12-v7/);
});

test('учитель: имя — только с согласием (записано кто и когда, один раз), видно в группе и в таблице группы; нет в таблице недели и в челлендже', async () => {
  const t = client();
  const { user } = await register(t, 'teacher');
  const g = (await t.post('/api/groups', { name: 'Шахмат 2Б' })).data.group;
  assert.equal((await t.get('/api/auth/me')).data.user.name_consent, false);
  const nm = 'Әли Б.';
  const r0 = await t.post('/api/children', { nickname: nm, avatar: 'at', group_id: g.id });
  assert.equal(r0.status, 400); assert.equal(r0.data.error.code, 'NAME_CONSENT_REQUIRED');
  assert.equal(named(nm), 0);
  assert.equal((await t.post('/api/children', { nickname: nm, avatar: 'at', group_id: g.id, name_consent: 'yes' })).data.error.code, 'NAME_CONSENT_REQUIRED');
  const r1 = await t.post('/api/children', { nickname: nm, avatar: 'at', group_id: g.id, name_consent: true });
  assert.equal(r1.status, 201, JSON.stringify(r1.data));
  const kid = r1.data.child;
  assert.equal(kid.nickname, nm);
  const cons = sql(`SELECT user_id, group_id, policy_version, created_at FROM name_consents WHERE user_id = '${user.id}'`);
  assert.equal(cons.length, 1); assert.equal(cons[0].policy_version, '2026-12-v7'); assert.equal(cons[0].group_id, null);
  assert.ok(Math.abs(cons[0].created_at - Date.now() / 1000) < 600, 'когда');
  const me = (await t.get('/api/auth/me')).data;
  assert.equal(me.user.name_consent, true);
  // второе имя — без флажка; согласие не дублируется
  const r2 = await t.post('/api/children', { nickname: 'Айгерім', avatar: 'pil', group_id: g.id });
  assert.equal(r2.status, 201);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM name_consents WHERE user_id = '${user.id}'`)[0].n, 1);
  // переименование — по тем же правилам
  assert.equal((await t.put(`/api/children/${kid.id}`, { nickname: 'Әли1' })).data.error.code, 'INVALID_NAME');
  assert.equal((await t.put(`/api/children/${kid.id}`, { nickname: 'хуй' })).data.error.code, 'BAD_NAME');
  assert.equal((await t.put(`/api/children/${kid.id}`, { nickname: 'Әлихан Б.' })).data.child.nickname, 'Әлихан Б.');

  // группа: ребёнок входит по коду и видит себя по имени
  const j = await client().post('/api/group/join', { code: g.join_code });
  assert.equal(j.status, 200);
  assert.ok(j.data.children.some((c) => c.nickname === 'Әлихан Б.'));
  const auth = { authorization: 'Bearer ' + j.data.token };

  // играет в Жылдам: в таблице группы — по имени, в таблице недели — нет
  const dev = device();
  const s = await client().post('/api/hype/rush/start', { mode: 3, device: dev, child_id: kid.id }, auth);
  assert.equal(s.status, 200, JSON.stringify(s.data));
  sql(`UPDATE rush_runs SET started_at = started_at - 60 WHERE id = '${s.data.run_id}'`);
  const f = await client().post('/api/hype/rush/finish', { run_id: s.data.run_id, device: dev, results: [1, 1, 1, 1, 1] }, auth);
  assert.equal(f.status, 200); assert.equal(f.data.rank, null);
  const gb = (await client().get(`/api/hype/board?scope=group&child_id=${kid.id}`, auth)).data;
  assert.ok(gb.rows.some((x) => x.nick === 'Әлихан Б.'), 'таблица группы — с именем');
  for (const m of [3, 5]) {
    const wk = JSON.stringify((await client().get(`/api/hype/board?scope=week&mode=${m}`)).data);
    assert.ok(!wk.includes('Әлихан') && !wk.includes('Айгерім'), 'имени нет в таблице недели');
  }
  // челлендж /c/<slug> и его режим экрана (?screen=1 берёт тот же GET, n до 50): имени нет, ребёнок группы туда не попадает
  const adm = client();
  const email = uniqueEmail('namesadm');
  await register(adm, 'teacher', email); makeAdmin(email);
  assert.equal((await adm.post('/api/auth/login', { email, password: PASSWORD })).status, 200);
  const slug = 'names-' + (Date.now() % 100000);
  const pad = (n) => String(n).padStart(2, '0');
  const loc = (x) => { const d = new Date((x + 5 * 3600) * 1000); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
  const now = Math.floor(Date.now() / 1000);
  assert.equal((await adm.post('/api/admin/events', { slug, title: 'Демо', starts: loc(now - 3600), ends: loc(now + 3600), mode: 3 })).status, 201);
  const es = await client().post('/api/hype/rush/start', { mode: 3, device: dev, child_id: kid.id, event: slug }, auth);
  assert.notEqual(es.status, 200, 'ребёнок группы не играет в челлендже');
  for (const q of ['', '?n=50']) {
    for (const c of [client(), adm]) {
      const ev = JSON.stringify((await c.get(`/api/hype/event/${slug}${q}`)).data);
      assert.ok(!ev.includes('Әлихан') && !ev.includes('Айгерім'), 'имени нет в челлендже');
    }
  }
  // кабинет учителя: имя видно; удаление ребёнка удаляет имя
  assert.ok((await t.get('/api/children')).data.children.some((c) => c.nickname === 'Әлихан Б.'));
  assert.equal((await t.del(`/api/children/${kid.id}`)).status, 200);
  assert.equal(named('Әлихан Б.'), 0);
  // удаление аккаунта удаляет и согласие
  assert.equal((await t.del('/api/auth/account', { password: PASSWORD })).status, 200);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM name_consents WHERE user_id = '${user.id}'`)[0].n, 0);
  assert.equal(named('Айгерім'), 0);
});

test('карточка «Бөлісу» рисует только счёт, режим и дату — ни ника, ни имени', () => {
  const src = readFileSync(join(ROOT, 'hype.js'), 'utf8');
  const i = src.indexOf('cardBlob');
  assert.ok(i > 0);
  const body = src.slice(i, src.indexOf('\n}', i));
  assert.ok(!/nick|name|child/i.test(body.replace(/\.name===|e\.name/g, '')), 'в карточке нет ника/имени');
});

test('прежний кабинет по ключу: согласие на кабинет, имя в кабинете; удаление группы удаляет детей с именами и согласие', async () => {
  const { key, space } = await seedSpace('group', 'Клуб');
  const h = { 'x-space-key': key };
  const c = client();
  assert.equal((await c.get('/api/space', h)).data.name_consent, false);
  assert.equal((await c.post('/api/space/children', { nickname: 'Дана С.', avatar: 'at' }, h)).data.error.code, 'NAME_CONSENT_REQUIRED');
  const k = await c.post('/api/space/children', { nickname: 'Дана С.', avatar: 'at', name_consent: true }, h);
  assert.equal(k.status, 201, JSON.stringify(k.data));
  assert.equal((await c.get('/api/space', h)).data.name_consent, true);
  assert.equal(sql(`SELECT policy_version AS v FROM name_consents WHERE group_id = '${space.id}'`)[0].v, '2026-12-v7');
  assert.equal((await c.put(`/api/space/children/${k.data.child.id}`, { nickname: 'Дана--С' }, h)).data.error.code, 'INVALID_NAME');
  assert.equal((await c.put(`/api/space/children/${k.data.child.id}`, { nickname: 'Дана' }, h)).data.child.nickname, 'Дана');
  assert.equal((await c.del('/api/space', undefined, h)).status, 200);
  assert.equal(named('Дана'), 0);
  assert.equal(sql(`SELECT COUNT(*) AS n FROM name_consents WHERE group_id = '${space.id}'`)[0].n, 0);
});

test('группа учителя: удаление группы удаляет детей кабинета группы вместе с именами', async () => {
  const t = client();
  await register(t, 'teacher');
  const g = (await t.post('/api/groups', { name: 'Шахмат 3В' })).data.group;
  const h = { 'x-space-id': g.id };
  const r = await t.post('/api/space/children', { nickname: 'Мирас Т.', avatar: 'at', name_consent: true }, h);
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(named('Мирас Т.'), 1);
  assert.equal((await t.del(`/api/groups/${g.id}`)).status, 200);
  assert.equal(named('Мирас Т.'), 0);
});
