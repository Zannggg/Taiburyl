import { json, readJson, route } from '../../_lib/http.js';
import { requireUser } from '../../_lib/auth.js';
import { parseAssessment } from '../../_lib/learn.js';
import { selfChild } from './index.js';

// Отчёт теста «Талдау» взрослого «для себя» (хранится 20 последних, как у детей групп).
export const onRequest = route({
  async POST(ctx) {
    const user = await requireUser(ctx);
    const rep = parseAssessment(await readJson(ctx.request));
    const id = await selfChild(ctx, user, true);
    await ctx.db.addAssessment(id, rep, ctx.now);
    return json({ ok: true });
  },
});
