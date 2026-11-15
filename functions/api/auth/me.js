import { ApiError, json, route } from '../../_lib/http.js';
import { currentUser, publicUser } from '../../_lib/auth.js';

export const onRequest = route({
  async GET(ctx) {
    const user = await currentUser(ctx);
    if (!user) throw new ApiError(401, 'UNAUTHORIZED');
    const out = publicUser(user);
    if (await ctx.db.selfReady()) out.self_child_id = await ctx.db.getSelfChildId(user.id);   // «свой профиль» (роль «для себя» или бывшая)
    return json({ user: out });
  },
});
