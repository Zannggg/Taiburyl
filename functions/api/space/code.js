import { json, route } from '../../_lib/http.js';
import { regenerateSpaceCode, requireSpace } from '../../_lib/space.js';

export const onRequest = route({
  // Новый код для детей (если старый попал не туда). Старый перестаёт работать сразу.
  async POST(ctx) {
    const space = await requireSpace(ctx);
    const join_code = await regenerateSpaceCode(ctx, space.id);
    return json({ join_code });
  },
});
