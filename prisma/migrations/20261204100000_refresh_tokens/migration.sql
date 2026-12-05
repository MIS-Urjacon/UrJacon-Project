-- Refresh tokens (7 days). The browser holds an opaque random token in an HttpOnly cookie; only its HMAC (keyed with
-- REFRESH_TOKEN_SECRET) is stored here, so a database leak cannot be used to sign in. Every refresh rotates the token:
-- the old row gets rotated_at (a 30 s grace covers two tabs refreshing together), a new row is added. Logout, a password
-- change, deactivating or deleting the user revoke the rows (revoked_at). Re-using a rotated token after the grace is
-- treated as theft: every token of that user is revoked.

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" SERIAL NOT NULL,
    "token_hash" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "last_used_at" TIMESTAMPTZ(3),
    "rotated_at" TIMESTAMPTZ(3),
    "revoked_at" TIMESTAMPTZ(3),
    "user_agent" TEXT NOT NULL DEFAULT '',
    "ip" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- AddForeignKey (deleting a user removes the tokens)
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RLS like every table: no policy for anon / authenticated; the server login urjacon_runtime gets its own.
ALTER TABLE public.refresh_tokens ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE r text;
BEGIN
  FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.refresh_tokens FROM %I', r);
    EXECUTE format('REVOKE ALL ON SEQUENCE public.refresh_tokens_id_seq FROM %I', r);
  END LOOP;
END $$;
REVOKE ALL ON TABLE public.refresh_tokens FROM PUBLIC;
REVOKE ALL ON SEQUENCE public.refresh_tokens_id_seq FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.refresh_tokens TO urjacon_runtime;
GRANT USAGE ON SEQUENCE public.refresh_tokens_id_seq TO urjacon_runtime;
CREATE POLICY urjacon_runtime_access ON public.refresh_tokens FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
