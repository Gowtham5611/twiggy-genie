ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "avatar_preset" text,
  ADD COLUMN IF NOT EXISTS "avatar_data_url" text;
