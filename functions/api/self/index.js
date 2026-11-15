import { ApiError, json, route } from '../../_lib/http.js';
import { requireUser } from '../../_lib/auth.js';

// «Менің прогресім» взрослого «для себя»: id «своего профиля», история тестов (до 20, новые первыми), точность по темам.
// Прогресс задач, дебютов и сказок — обычный /api/progress?child_id=<self_child_id>.
export async function selfChild(ctx, user, create) {
  if (!(await ctx.db.selfReady())) throw new ApiError(503, 'NOT_AVAILABLE');
  const id = create ? await ctx.db.ensureSelfChild(user.id, ctx.now) : await ctx.db.getSelfChildId(user.id);
  if (!id) throw new ApiError(404, 'NOT_FOUND');
  return id;
}

export const onRequest = route({
  async GET(ctx) {
    const user = await requireUser(ctx);
    const id = await selfChild(ctx, user, !!user.self_learner);
    const assessments = (await ctx.db.listAssessmentsOf(id)).map((r) => {
      let themes = {}; try { themes = JSON.parse(r.themes); } catch { /* пусто */ }
      return { rating: r.rating, solved: r.solved, total: r.total, themes, created_at: r.created_at };
    });
    const themes = (await ctx.db.themeStatsOf(id)).map((r) => ({ theme: r.theme, n: r.n | 0, clean: r.clean | 0 }));
    return json({ child_id: id, assessments, themes });
  },
});
