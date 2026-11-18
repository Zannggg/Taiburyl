import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { keyHash, limit, maybePurge, requireSpace } from '../../_lib/auth.js';
import { generateCode, generateKey, normalizeKey } from '../../_lib/codes.js';
import { isUniqueViolation } from '../../_lib/db.js';
import * as v from '../../_lib/validate.js';

const publicSpace = (g) => ({ id: g.id, type: g.type, name: g.name, join_code: g.join_code, created_at: g.created_at });

async function insertSpace(ctx, type, name) {
  for (let i = 0; i < 8; i++) {
    const key = generateKey();
    const join_code = generateCode(6);
    try {
      const id = await ctx.db.createSpace(type, name, join_code, await keyHash(normalizeKey(key)), ctx.now);
      return { id, key, join_code };
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  throw new Error('space generation failed');
}

export const onRequest = route({
  // Создание группы или семьи. Только название; ключ показывается один раз, в базе остаётся хеш.
  async POST(ctx) {
    const body = await readJson(ctx.request);
    const type = v.oneOf(body.type, v.SPACE_TYPES, 'BAD_REQUEST', 'type');
    const name = v.groupName(body.name);
    await limit(ctx, 'space-create', ctx.ip, v.MAX_CREATE_PER_DAY, 86400);
    await maybePurge(ctx, true);
    const made = await insertSpace(ctx, type, name);
    return json({ space: { id: made.id, type, name, join_code: made.join_code, created_at: ctx.now }, key: made.key }, 201);
  },

  // Кабинет: группа/семья, дети с прогрессом, аулы режима класса.
  async GET(ctx) {
    const space = await requireSpace(ctx);
    await maybePurge(ctx);
    const children = await ctx.db.listSpaceChildren(space.id);
    const class_auls = space.type === 'group' ? await ctx.db.listClassAuls(space.id) : [];
    return json({ space: publicSpace(space), children, class_auls, max_children: v.MAX_CHILDREN_SPACE[space.type] });
  },

  async DELETE(ctx) {
    const space = await requireSpace(ctx);
    await ctx.db.deleteSpace(space.id);
    return json({ ok: true });
  },
});
