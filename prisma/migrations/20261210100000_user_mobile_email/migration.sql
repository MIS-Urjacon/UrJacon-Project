-- User management: every user can have a mobile number (10 digits) and an email address. Both are optional.
ALTER TABLE "users" ADD COLUMN "mobile_number" TEXT NOT NULL DEFAULT '';
ALTER TABLE "users" ADD COLUMN "email" TEXT NOT NULL DEFAULT '';
ALTER TABLE "users"
  ADD CONSTRAINT "users_mobile_chk" CHECK (mobile_number = '' OR mobile_number ~ '^[0-9]{10}$'),
  ADD CONSTRAINT "users_email_chk" CHECK (email = '' OR email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');
