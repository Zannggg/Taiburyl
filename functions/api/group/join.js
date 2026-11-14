import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { guardFailures, limit, maybePurge, recordFailure } from '../../_lib/auth.js';
import { newToken, sha256Hex } from '../../_lib/crypto.js';
import { normalizeCode } from '../../_lib/codes.js';
import { childHomework, publicSpaceChild } from '../../_lib/space.js';

export const GROUP_TOKEN_TTL = 4 * 3600;              // группа учителя с аккаунтом (прежний вход в центре)
export const DEVICE_TOKEN_TTL = 90 * 86400;           // группа/семья по ключу: устройство запоминает код до выхода
export const CODE_FAILS = 20;                          // неудачных вводов кода с одного IP за 10 минут

export const onRequest = route({
  // Вход устройства по коду группы или семьи: список детей и токен. Код вводит взрослый один раз.
  async POST(ctx) {
    const body = await readJson(ctx.request);
    // Лимит по IP достаточно щедрый: в центре все устройства сидят за одним IP.
    await limit(ctx, 'gjoin-ip', ctx.ip, 120, 600);
    await guardFailures(ctx, 'gjoin-fail', ctx.ip, CODE_FAILS);
    await maybePurge(ctx);

    const code = normalizeCode(body.code);
    const group = code.length === 6 ? await ctx.db.getGroupByCode(code) : null;
    if (!group) {
      await recordFailure(ctx, 'gjoin-fail', ctx.ip, 600);
      throw new ApiError(404, 'GROUP_CODE_INVALID', { field: 'code' });
    }

    const byKey = group.teacher_id === null;
    const ttl = byKey ? DEVICE_TOKEN_TTL : GROUP_TOKEN_TTL;
    const token = newToken();
    await ctx.db.createGroupToken(group.id, await sha256Hex(token), ctx.now + ttl, ctx.now);
    if (byKey) await ctx.db.touchSpace(group.id, ctx.now);
    const children = byKey
      ? (await ctx.db.listSpaceChildren(group.id)).map((c) => ({ id: c.id, nickname: c.nickname, avatar: c.avatar }))
      : await ctx.db.listChildrenOfGroup(group.id);
    const class_auls = (await ctx.db.listClassAuls(group.id)).map((r) => r.aul_id);
    const homework = await childHomework(ctx, group);
    return json({ group: { name: group.name, type: group.type, track: group.track || 'tales' }, children, class_auls, homework, token, expires_in: ttl });
  },
});
