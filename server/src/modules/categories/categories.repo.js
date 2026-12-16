import { asc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { categories } from '../../db/schema.js';

export function findAllCategories() {
  return db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.name));
}
