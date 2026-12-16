import { COUNTRY } from '@app/shared';
import { sql } from 'drizzle-orm';

export const sqlToday = sql`(now() AT TIME ZONE ${COUNTRY.timezone})::date`;
