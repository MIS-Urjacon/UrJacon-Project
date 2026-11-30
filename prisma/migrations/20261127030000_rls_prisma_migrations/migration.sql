-- Prisma's migration history: hide it from the anon / public API key like every other table.
-- Prisma connects as the table owner, so its own reads and writes are not affected.
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
