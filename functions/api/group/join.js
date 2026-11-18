import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { limit, maybePurge } from '../../_lib/auth.js';
import { newToken, sha256Hex } from '../../_lib/crypto.js';
import { normalizeCode } from '../../_lib/codes.js';

export const GROUP_TOKEN_TTL = 4 * 3600;

export const onRequest = route({
  // Вход ребёнка в центре без аккаунта: join-код → список детей группы и токен на 4 часа.
  async POST(ctx) {
    const body = await readJson(ctx.request);
    // Лимит по IP достаточно щедрый: в центре все устройства сидят за одним IP.
    await limit(ctx, 'gjoin-ip', ctx.ip, 60, 600);
    await maybePurge(ctx);

    const code = normalizeCode(body.code);
    const group = code.length === 6 ? await ctx.db.getGroupByCode(code) : null;
    if (!group) throw new ApiError(404, 'GROUP_CODE_INVALID', { field: 'code' });

    await ctx.db.touchGroup(group.id, ctx.now);
    const token = newToken();
    await ctx.db.createGroupToken(group.id, await sha256Hex(token), ctx.now + GROUP_TOKEN_TTL, ctx.now);
    const children = await ctx.db.listChildrenOfGroup(group.id);
    const class_auls = group.type === 'group' ? await ctx.db.listClassAuls(group.id) : [];
    return json({ group: { name: group.name, type: group.type }, children, class_auls, token, expires_in: GROUP_TOKEN_TTL });
  },
});
