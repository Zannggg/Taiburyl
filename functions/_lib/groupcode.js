import { generateCode } from './codes.js';
import { isUniqueViolation } from './db.js';

// Вставка группы с уникальным join-кодом (повтор при редком совпадении).
export async function createGroupWithCode(ctx, teacherId, name) {
  for (let i = 0; i < 8; i++) {
    const join_code = generateCode(6);
    try {
      const id = await ctx.db.createGroup(teacherId, name, join_code, ctx.now);
      return { id, join_code };
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  throw new Error('join code generation failed');
}

export async function regenerateGroupCode(ctx, groupId) {
  for (let i = 0; i < 8; i++) {
    const join_code = generateCode(6);
    try {
      await ctx.db.setGroupCode(groupId, join_code);
      return join_code;
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  throw new Error('join code generation failed');
}
