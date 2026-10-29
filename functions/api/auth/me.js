import { ApiError, json, route } from '../../_lib/http.js';
import { currentUser, publicUser } from '../../_lib/auth.js';

export const onRequest = route({
  async GET(ctx) {
    const user = await currentUser(ctx);
    if (!user) throw new ApiError(401, 'UNAUTHORIZED');
    return json({ user: publicUser(user) });
  },
});
