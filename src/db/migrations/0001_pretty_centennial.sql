ALTER TABLE "conversation_restrictions" ADD COLUMN "pending_confirmation_id" text;--> statement-breakpoint
ALTER TABLE "conversation_restrictions" ADD COLUMN "pending_cart_hash" text;--> statement-breakpoint
ALTER TABLE "conversation_restrictions" ADD COLUMN "pending_requires_high_value_ack" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "conversation_restrictions" ADD COLUMN "pending_total" integer;