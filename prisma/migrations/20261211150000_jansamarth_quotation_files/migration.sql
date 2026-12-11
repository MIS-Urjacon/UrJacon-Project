-- JanSamarth popup has a "Quotation Image" field (quotationFiles) whose column was missing after the page-table restructure,
-- so submitting the page failed with: column "quotation_files" of relation "jansamarth" does not exist.
ALTER TABLE "jansamarth" ADD COLUMN IF NOT EXISTS "quotation_files" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "jansamarth" ADD CONSTRAINT "jansamarth_quotation_files_chk" CHECK (jsonb_typeof("quotation_files") = 'array');
