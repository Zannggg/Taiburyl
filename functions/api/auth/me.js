import { ApiError, json, route } from '../../_lib/http.js';
import { currentUser, publicUser } from '../../_lib/auth.js';
import { entitlements, publicSub } from '../../_lib/subs.js';
import { hasConsent } from '../../_lib/childname.js';

export const onRequest = route({
  async GET(ctx) {
    const user = await currentUser(ctx);
    if (!user) throw new ApiError(401, 'UNAUTHORIZED');
    const out = publicUser(user);
    if (await ctx.db.selfReady()) out.self_child_id = await ctx.db.getSelfChildId(user.id);   // «свой профиль» (роль «для себя» или бывшая)
    // v2: подписка (плашка за 3 дня до конца, мягкий переход после) и доступные фичи; без миграции 0008 — бесплатный уровень
    let sub = null, last = null;
    if (await ctx.db.subsReady()) { sub = await ctx.db.activeSubscription(user.id, ctx.now); if (!sub) last = await ctx.db.lastSubscription(user.id); }
    out.subscription = publicSub(sub, last, ctx.now);
    out.access = entitlements(ctx.env, sub);
    out.name_consent = await hasConsent(ctx, { userId: user.id });   // согласие родителя на имя ребёнка уже подтверждено (v7)
    return json({ user: out });
  },
});
