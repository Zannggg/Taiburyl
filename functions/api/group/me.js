import { ApiError, json, route } from '../../_lib/http.js';
import { limit } from '../../_lib/auth.js';
import { sha256Hex } from '../../_lib/crypto.js';
import { childHomework } from '../../_lib/space.js';

// Состояние устройства, вошедшего по коду: название, дети, аулы, пройденные классом.
// Нужен, когда взрослый добавил детей после того, как устройство вошло. Выход: POST /api/group/me с методом DELETE.
export async function tokenRow(ctx) {
  const m = /^Bearer (\S+)$/.exec(ctx.request.headers.get('authorization') || '');
  const hash = m ? await sha256Hex(m[1]) : null;
  const row = hash ? await ctx.db.getGroupToken(hash, ctx.now) : null;
  if (!row) throw new ApiError(401, 'GROUP_TOKEN_INVALID');
  await limit(ctx, 'gprog', hash, 600, 600);
  return { ...row, hash };
}

export const onRequest = route({
  async GET(ctx) {
    const row = await tokenRow(ctx);
    const group = await ctx.db.getGroup(row.group_id);
    if (!group) throw new ApiError(401, 'GROUP_TOKEN_INVALID');
    const byKey = group.teacher_id === null;
    const children = byKey
      ? (await ctx.db.listSpaceChildren(group.id)).map((c) => ({ id: c.id, nickname: c.nickname, avatar: c.avatar }))
      : await ctx.db.listChildrenOfGroup(group.id);
    const class_auls = (await ctx.db.listClassAuls(group.id)).map((r) => r.aul_id);
    const homework = await childHomework(ctx, group);
    return json({ group: { name: group.name, type: group.type, track: group.track || 'tales' }, children, class_auls, homework });
  },

  // «Выйти» на устройстве: токен удаляется на сервере.
  async DELETE(ctx) {
    const row = await tokenRow(ctx);
    await ctx.db.deleteGroupToken(row.hash);
    return json({ ok: true });
  },
});
