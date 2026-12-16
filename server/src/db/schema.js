import { FIELD_RULES, ROLES, SUBMISSION_STATUS } from '@app/shared';
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  char,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  pgView,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

const rawNumber = (value) => sql.raw(String(value));
const rawText = (value) => sql.raw(`'${value}'`);

const lengthBetween = (column, rules) =>
  sql`char_length(${column}) BETWEEN ${rawNumber(rules.min)} AND ${rawNumber(rules.max)}`;

const valueBetween = (column, rules) =>
  sql`${column} BETWEEN ${rawNumber(rules.min)} AND ${rawNumber(rules.max)}`;

const timestamptz = (name) => timestamp(name, { withTimezone: true });

const createdAt = () => timestamptz('created_at').notNull().defaultNow();
const updatedAt = () => timestamptz('updated_at').notNull().defaultNow();

export const userRole = pgEnum('user_role', [ROLES.USER, ROLES.ADMIN]);

export const submissionStatus = pgEnum('submission_status', [
  SUBMISSION_STATUS.PENDING,
  SUBMISSION_STATUS.APPROVED,
  SUBMISSION_STATUS.REJECTED,
]);

export const users = pgTable(
  'users',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    email: varchar('email', { length: FIELD_RULES.email.max }).notNull().unique('users_email_key'),
    name: varchar('name', { length: FIELD_RULES.userName.max }).notNull(),
    passwordHash: char('password_hash', {
      length: FIELD_RULES.passwordHash.length,
    }).notNull(),
    role: userRole('role').notNull().default(ROLES.USER),
    isBlocked: boolean('is_blocked').notNull().default(false),
    emailVerifiedAt: timestamptz('email_verified_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    passwordChangedAt: timestamptz('password_changed_at'),
  },
  (table) => [
    check('users_email_lowercase', sql`${table.email} = lower(${table.email})`),
    check(
      'users_name_min_length',
      sql`char_length(${table.name}) >= ${rawNumber(FIELD_RULES.userName.min)}`,
    ),
  ],
);

export const categories = pgTable(
  'categories',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    name: varchar('name', { length: FIELD_RULES.categoryName.max }).notNull(),
  },
  (table) => [uniqueIndex('categories_name_lower_key').on(sql`lower(${table.name})`)],
);

export const cities = pgTable(
  'cities',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    name: varchar('name', { length: FIELD_RULES.cityName.max }).notNull(),
    wikidataId: varchar('wikidata_id', {
      length: FIELD_RULES.wikidataId.max,
    }).unique('cities_wikidata_id_key'),
    lat: doublePrecision('lat').notNull(),
    lng: doublePrecision('lng').notNull(),
    boundary: jsonb('boundary').$type(),
  },
  (table) => [
    uniqueIndex('cities_name_lower_key').on(sql`lower(${table.name})`),
    check('cities_lat_range', valueBetween(table.lat, FIELD_RULES.lat)),
    check('cities_lng_range', valueBetween(table.lng, FIELD_RULES.lng)),
    check(
      'cities_boundary_type',
      sql`${table.boundary} IS NULL OR ${table.boundary}->>'type' IN ('Polygon', 'MultiPolygon')`,
    ),
  ],
);

function exhibitionColumns() {
  return {
    title: varchar('title', { length: FIELD_RULES.title.max }).notNull(),
    description: text('description'),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    cityId: integer('city_id')
      .notNull()
      .references(() => cities.id, { onDelete: 'restrict' }),
    address: varchar('address', { length: FIELD_RULES.address.max }),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    endDate: date('end_date', { mode: 'string' }).notNull(),
    price: numeric('price', {
      precision: FIELD_RULES.price.precision,
      scale: FIELD_RULES.price.scale,
      mode: 'number',
    }),
    imageUrl: varchar('image_url', { length: FIELD_RULES.imageUrl.max }),
  };
}

function exhibitionChecks(prefix, table) {
  return [
    check(
      `${prefix}_title_min_length`,
      sql`char_length(${table.title}) >= ${rawNumber(FIELD_RULES.title.min)}`,
    ),
    check(
      `${prefix}_description_length`,
      lengthBetween(table.description, FIELD_RULES.description),
    ),
    check(
      `${prefix}_address_min_length`,
      sql`char_length(${table.address}) >= ${rawNumber(FIELD_RULES.address.min)}`,
    ),
    check(`${prefix}_lat_range`, valueBetween(table.lat, FIELD_RULES.lat)),
    check(`${prefix}_lng_range`, valueBetween(table.lng, FIELD_RULES.lng)),
    check(`${prefix}_dates_order`, sql`${table.endDate} >= ${table.startDate}`),
    check(`${prefix}_price_non_negative`, sql`${table.price} >= 0`),
    check(`${prefix}_image_url_format`, sql`${table.imageUrl} ~ '^https?://'`),
    check(
      `${prefix}_address_or_coords`,
      sql`${table.address} IS NOT NULL OR ${table.lat} IS NOT NULL`,
    ),
    check(`${prefix}_coords_pair`, sql`(${table.lat} IS NULL) = (${table.lng} IS NULL)`),
  ];
}

export const exhibitions = pgTable(
  'exhibitions',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    ...exhibitionColumns(),
    savedCount: integer('saved_count').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    ...exhibitionChecks('exhibitions', table),
    check('exhibitions_saved_count_non_negative', sql`${table.savedCount} >= 0`),
    index('idx_exhibitions_city').on(table.cityId),
    index('idx_exhibitions_category').on(table.categoryId),
    index('idx_exhibitions_start_date').on(table.startDate),
    index('idx_exhibitions_end_date').on(table.endDate),
    index('idx_exhibitions_title_trgm').using('gin', table.title.op('gin_trgm_ops')),
  ],
);

export const submissions = pgTable(
  'submissions',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ...exhibitionColumns(),
    status: submissionStatus('status').notNull().default(SUBMISSION_STATUS.PENDING),
    rejectReason: varchar('reject_reason', {
      length: FIELD_RULES.rejectReason.max,
    }),
    reviewedBy: integer('reviewed_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    reviewedAt: timestamptz('reviewed_at'),
    exhibitionId: integer('exhibition_id')
      .unique('submissions_exhibition_id_key')
      .references(() => exhibitions.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    ...exhibitionChecks('submissions', table),
    check(
      'submissions_reject_reason_min_length',
      sql`char_length(${table.rejectReason}) >= ${rawNumber(FIELD_RULES.rejectReason.min)}`,
    ),
    check(
      'submissions_status_fields',
      sql`(${table.status} = ${rawText(SUBMISSION_STATUS.PENDING)}
            AND ${table.reviewedBy} IS NULL AND ${table.reviewedAt} IS NULL
            AND ${table.rejectReason} IS NULL AND ${table.exhibitionId} IS NULL)
       OR (${table.status} = ${rawText(SUBMISSION_STATUS.APPROVED)}
            AND ${table.reviewedAt} IS NOT NULL AND ${table.rejectReason} IS NULL)
       OR (${table.status} = ${rawText(SUBMISSION_STATUS.REJECTED)}
            AND ${table.reviewedAt} IS NOT NULL AND ${table.rejectReason} IS NOT NULL
            AND ${table.exhibitionId} IS NULL)`,
    ),
    index('idx_submissions_status_created').on(table.status, table.createdAt),
    index('idx_submissions_user_created').on(table.userId, table.createdAt.desc()),
    index('idx_submissions_user_pending')
      .on(table.userId)
      .where(sql`${table.status} = ${rawText(SUBMISSION_STATUS.PENDING)}`),
  ],
);

export const savedExhibitions = pgTable(
  'saved_exhibitions',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    exhibitionId: integer('exhibition_id')
      .notNull()
      .references(() => exhibitions.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({
      name: 'saved_exhibitions_pkey',
      columns: [table.userId, table.exhibitionId],
    }),
    index('idx_saved_user_created').on(table.userId, table.createdAt.desc()),
    index('idx_saved_exhibition').on(table.exhibitionId),
  ],
);

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id').references(() => categories.id, {
      onDelete: 'cascade',
    }),
    cityId: integer('city_id').references(() => cities.id, {
      onDelete: 'cascade',
    }),
    createdAt: createdAt(),
  },
  (table) => [
    check(
      'subscriptions_target_required',
      sql`${table.categoryId} IS NOT NULL OR ${table.cityId} IS NOT NULL`,
    ),
    unique('subscriptions_unique_key')
      .on(table.userId, table.categoryId, table.cityId)
      .nullsNotDistinct(),
    index('idx_subscriptions_category').on(table.categoryId),
    index('idx_subscriptions_city').on(table.cityId),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    exhibitionId: integer('exhibition_id')
      .notNull()
      .references(() => exhibitions.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
    readAt: timestamptz('read_at'),
  },
  (table) => [
    unique('notifications_user_exhibition_key').on(table.userId, table.exhibitionId),
    index('idx_notifications_user_created').on(table.userId, table.createdAt.desc()),
    index('idx_notifications_unread').on(table.userId).where(sql`${table.readAt} IS NULL`),
    index('idx_notifications_exhibition').on(table.exhibitionId),
  ],
);

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: char('token_hash', { length: FIELD_RULES.tokenHash.length })
      .notNull()
      .unique('refresh_tokens_token_hash_key'),
    familyId: uuid('family_id').notNull(),
    expiresAt: timestamptz('expires_at').notNull(),
    revokedAt: timestamptz('revoked_at'),
    createdAt: createdAt(),
  },
  (table) => [
    index('idx_refresh_user').on(table.userId),
    index('idx_refresh_family').on(table.familyId),
  ],
);

export const vExhibitionCards = pgView('v_exhibition_cards', {
  id: integer('id').notNull(),
  title: varchar('title').notNull(),
  description: text('description'),
  categoryId: integer('category_id').notNull(),
  categoryName: varchar('category_name').notNull(),
  cityId: integer('city_id').notNull(),
  cityName: varchar('city_name').notNull(),
  address: varchar('address'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  startDate: date('start_date', { mode: 'string' }).notNull(),
  endDate: date('end_date', { mode: 'string' }).notNull(),
  price: numeric('price', { mode: 'number' }),
  imageUrl: varchar('image_url'),
  savedCount: integer('saved_count').notNull(),
  createdAt: timestamptz('created_at').notNull(),
  updatedAt: timestamptz('updated_at').notNull(),
}).existing();

export const vCategoryEngagement = pgView('v_category_engagement', {
  categoryId: integer('category_id').notNull(),
  categoryName: varchar('category_name').notNull(),
  exhibitionsCount: integer('exhibitions_count').notNull(),
  savedTotal: integer('saved_total').notNull(),
}).existing();
