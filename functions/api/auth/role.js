import { ApiError, json, readJson, route } from '../../_lib/http.js';
import { publicUser, requireUser } from '../../_lib/auth.js';
import * as v from '../../_lib/validate.js';

// Смена роли: { role: 'parent' | 'teacher' | 'self' }. Прогресс «своего профиля» сохраняется при любой смене.
// Учитель с группами роль не меняет (передачи групп нет) — ROLE_HAS_GROUPS.
export const onRequest = route({
  async PUT(ctx) {
    const user = await requireUser(ctx);
    const body = await readJson(ctx.request);
    const role = v.oneOf(body.role, v.REG_ROLES, 'INVALID_ROLE', 'role');
    const ready = await ctx.db.selfReady();
    if (!ready && (role === 'self' || user.self_learner)) throw new ApiError(503, 'NOT_AVAILABLE');
    if (user.role === 'teacher' && role !== 'teacher' && (await ctx.db.countGroups(user.id)) > 0) throw new ApiError(409, 'ROLE_HAS_GROUPS');
    if (ready) await ctx.db.setUserRole(user.id, role === 'self' ? 'parent' : role, role === 'self');
    else await ctx.db.setUserRole0(user.id, role);
    if (role === 'self') await ctx.db.ensureSelfChild(user.id, ctx.now);
    return json({ user: publicUser(await ctx.db.getUserById(user.id)) });
  },
});
