import { and, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { savedExhibitions } from '../../db/schema.js';

export async function insertSaved(userId, exhibitionId) {
  await db.insert(savedExhibitions).values({ userId, exhibitionId });
}

/** false - выставки не было в списке. */
export async function deleteSaved(userId, exhibitionId) {
  const deleted = await db
    .delete(savedExhibitions)
    .where(
      and(eq(savedExhibitions.userId, userId), eq(savedExhibitions.exhibitionId, exhibitionId)),
    )
    .returning({ exhibitionId: savedExhibitions.exhibitionId });
  return deleted.length > 0;
}
