import { eq } from 'drizzle-orm';
import { users } from '../../db/schema.js';

export async function updateUserName(executor, userId, name) {
  await executor.update(users).set({ name }).where(eq(users.id, userId));
}
