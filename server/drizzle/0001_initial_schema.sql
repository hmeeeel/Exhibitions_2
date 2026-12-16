CREATE TYPE "public"."submission_status" AS ENUM('pending', 'approved', 'rejected'); 
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin'); 
CREATE TABLE "categories" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(80) NOT NULL
);
 
CREATE TABLE "cities" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(80) NOT NULL,
	"wikidata_id" varchar(20),
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"boundary" jsonb,
	CONSTRAINT "cities_wikidata_id_key" UNIQUE("wikidata_id"),
	CONSTRAINT "cities_lat_range" CHECK ("cities"."lat" BETWEEN -90 AND 90),
	CONSTRAINT "cities_lng_range" CHECK ("cities"."lng" BETWEEN -180 AND 180),
	CONSTRAINT "cities_boundary_type" CHECK ("cities"."boundary" IS NULL OR "cities"."boundary"->>'type' IN ('Polygon', 'MultiPolygon'))
);
 
CREATE TABLE "exhibitions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "exhibitions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" varchar(150) NOT NULL,
	"description" text NOT NULL,
	"category_id" integer NOT NULL,
	"city_id" integer NOT NULL,
	"address" varchar(200) NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"price" numeric(10, 2),
	"image_url" varchar(500),
	"saved_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exhibitions_title_min_length" CHECK (char_length("exhibitions"."title") >= 3),
	CONSTRAINT "exhibitions_description_length" CHECK (char_length("exhibitions"."description") BETWEEN 20 AND 5000),
	CONSTRAINT "exhibitions_address_min_length" CHECK (char_length("exhibitions"."address") >= 3),
	CONSTRAINT "exhibitions_lat_range" CHECK ("exhibitions"."lat" BETWEEN -90 AND 90),
	CONSTRAINT "exhibitions_lng_range" CHECK ("exhibitions"."lng" BETWEEN -180 AND 180),
	CONSTRAINT "exhibitions_dates_order" CHECK ("exhibitions"."end_date" >= "exhibitions"."start_date"),
	CONSTRAINT "exhibitions_price_non_negative" CHECK ("exhibitions"."price" >= 0),
	CONSTRAINT "exhibitions_image_url_format" CHECK ("exhibitions"."image_url" ~ '^https?://'),
	CONSTRAINT "exhibitions_coords_pair" CHECK (("exhibitions"."lat" IS NULL) = ("exhibitions"."lng" IS NULL)),
	CONSTRAINT "exhibitions_saved_count_non_negative" CHECK ("exhibitions"."saved_count" >= 0)
);
 
CREATE TABLE "notifications" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "notifications_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"exhibition_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone,
	CONSTRAINT "notifications_user_exhibition_key" UNIQUE("user_id","exhibition_id")
);
 
CREATE TABLE "refresh_tokens" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "refresh_tokens_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"token_hash" char(64) NOT NULL,
	"family_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refresh_tokens_token_hash_key" UNIQUE("token_hash")
);
 
CREATE TABLE "saved_exhibitions" (
	"user_id" integer NOT NULL,
	"exhibition_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "saved_exhibitions_pkey" PRIMARY KEY("user_id","exhibition_id")
);
 
CREATE TABLE "submissions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "submissions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"title" varchar(150) NOT NULL,
	"description" text NOT NULL,
	"category_id" integer NOT NULL,
	"city_id" integer NOT NULL,
	"address" varchar(200) NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"price" numeric(10, 2),
	"image_url" varchar(500),
	"status" "submission_status" DEFAULT 'pending' NOT NULL,
	"reject_reason" varchar(500),
	"reviewed_by" integer,
	"reviewed_at" timestamp with time zone,
	"exhibition_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "submissions_exhibition_id_key" UNIQUE("exhibition_id"),
	CONSTRAINT "submissions_title_min_length" CHECK (char_length("submissions"."title") >= 3),
	CONSTRAINT "submissions_description_length" CHECK (char_length("submissions"."description") BETWEEN 20 AND 5000),
	CONSTRAINT "submissions_address_min_length" CHECK (char_length("submissions"."address") >= 3),
	CONSTRAINT "submissions_lat_range" CHECK ("submissions"."lat" BETWEEN -90 AND 90),
	CONSTRAINT "submissions_lng_range" CHECK ("submissions"."lng" BETWEEN -180 AND 180),
	CONSTRAINT "submissions_dates_order" CHECK ("submissions"."end_date" >= "submissions"."start_date"),
	CONSTRAINT "submissions_price_non_negative" CHECK ("submissions"."price" >= 0),
	CONSTRAINT "submissions_image_url_format" CHECK ("submissions"."image_url" ~ '^https?://'),
	CONSTRAINT "submissions_coords_pair" CHECK (("submissions"."lat" IS NULL) = ("submissions"."lng" IS NULL)),
	CONSTRAINT "submissions_reject_reason_min_length" CHECK (char_length("submissions"."reject_reason") >= 5),
	CONSTRAINT "submissions_status_fields" CHECK (("submissions"."status" = 'pending'
            AND "submissions"."reviewed_by" IS NULL AND "submissions"."reviewed_at" IS NULL
            AND "submissions"."reject_reason" IS NULL AND "submissions"."exhibition_id" IS NULL)
       OR ("submissions"."status" = 'approved'
            AND "submissions"."reviewed_at" IS NOT NULL AND "submissions"."reject_reason" IS NULL)
       OR ("submissions"."status" = 'rejected'
            AND "submissions"."reviewed_at" IS NOT NULL AND "submissions"."reject_reason" IS NOT NULL
            AND "submissions"."exhibition_id" IS NULL))
);
 
CREATE TABLE "subscriptions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "subscriptions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"category_id" integer,
	"city_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscriptions_unique_key" UNIQUE NULLS NOT DISTINCT("user_id","category_id","city_id"),
	CONSTRAINT "subscriptions_target_required" CHECK ("subscriptions"."category_id" IS NOT NULL OR "subscriptions"."city_id" IS NOT NULL)
);
 
CREATE TABLE "users" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"email" varchar(254) NOT NULL,
	"name" varchar(60) NOT NULL,
	"password_hash" char(60) NOT NULL,
	"role" "user_role" DEFAULT 'user' NOT NULL,
	"is_blocked" boolean DEFAULT false NOT NULL,
	"email_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"password_changed_at" timestamp with time zone,
	CONSTRAINT "users_email_key" UNIQUE("email"),
	CONSTRAINT "users_email_lowercase" CHECK ("users"."email" = lower("users"."email")),
	CONSTRAINT "users_name_min_length" CHECK (char_length("users"."name") >= 2)
);
 
ALTER TABLE "exhibitions" ADD CONSTRAINT "exhibitions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action; 
ALTER TABLE "exhibitions" ADD CONSTRAINT "exhibitions_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action; 
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; 
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_exhibition_id_exhibitions_id_fk" FOREIGN KEY ("exhibition_id") REFERENCES "public"."exhibitions"("id") ON DELETE cascade ON UPDATE no action; 
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; 
ALTER TABLE "saved_exhibitions" ADD CONSTRAINT "saved_exhibitions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; 
ALTER TABLE "saved_exhibitions" ADD CONSTRAINT "saved_exhibitions_exhibition_id_exhibitions_id_fk" FOREIGN KEY ("exhibition_id") REFERENCES "public"."exhibitions"("id") ON DELETE cascade ON UPDATE no action; 
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; 
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action; 
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action; 
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; 
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_exhibition_id_exhibitions_id_fk" FOREIGN KEY ("exhibition_id") REFERENCES "public"."exhibitions"("id") ON DELETE set null ON UPDATE no action; 
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; 
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action; 
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action; 
CREATE UNIQUE INDEX "categories_name_lower_key" ON "categories" USING btree (lower("name")); 
CREATE UNIQUE INDEX "cities_name_lower_key" ON "cities" USING btree (lower("name")); 
CREATE INDEX "idx_exhibitions_city" ON "exhibitions" USING btree ("city_id"); 
CREATE INDEX "idx_exhibitions_category" ON "exhibitions" USING btree ("category_id"); 
CREATE INDEX "idx_exhibitions_start_date" ON "exhibitions" USING btree ("start_date"); 
CREATE INDEX "idx_exhibitions_end_date" ON "exhibitions" USING btree ("end_date"); 
CREATE INDEX "idx_exhibitions_title_trgm" ON "exhibitions" USING gin ("title" gin_trgm_ops); 
CREATE INDEX "idx_notifications_user_created" ON "notifications" USING btree ("user_id","created_at" DESC NULLS LAST); 
CREATE INDEX "idx_notifications_unread" ON "notifications" USING btree ("user_id") WHERE "notifications"."read_at" IS NULL; 
CREATE INDEX "idx_notifications_exhibition" ON "notifications" USING btree ("exhibition_id"); 
CREATE INDEX "idx_refresh_user" ON "refresh_tokens" USING btree ("user_id"); 
CREATE INDEX "idx_refresh_family" ON "refresh_tokens" USING btree ("family_id"); 
CREATE INDEX "idx_saved_user_created" ON "saved_exhibitions" USING btree ("user_id","created_at" DESC NULLS LAST); 
CREATE INDEX "idx_saved_exhibition" ON "saved_exhibitions" USING btree ("exhibition_id"); 
CREATE INDEX "idx_submissions_status_created" ON "submissions" USING btree ("status","created_at"); 
CREATE INDEX "idx_submissions_user_created" ON "submissions" USING btree ("user_id","created_at" DESC NULLS LAST); 
CREATE INDEX "idx_submissions_user_pending" ON "submissions" USING btree ("user_id") WHERE "submissions"."status" = 'pending'; 
CREATE INDEX "idx_subscriptions_category" ON "subscriptions" USING btree ("category_id"); 
CREATE INDEX "idx_subscriptions_city" ON "subscriptions" USING btree ("city_id");