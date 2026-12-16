ALTER TABLE "exhibitions" ALTER COLUMN "address" DROP NOT NULL;
ALTER TABLE "submissions" ALTER COLUMN "address" DROP NOT NULL;
ALTER TABLE "exhibitions" ADD CONSTRAINT "exhibitions_address_or_coords" CHECK ("exhibitions"."address" IS NOT NULL OR "exhibitions"."lat" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_address_or_coords" CHECK ("submissions"."address" IS NOT NULL OR "submissions"."lat" IS NOT NULL);