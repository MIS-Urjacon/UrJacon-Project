-- Installation Submission: the PMSG Application No. and Portal Submission Date inputs are replaced by an image upload
-- (jsonb list [{url, name, type?}], like every other page upload). Old rows keep their application no. and date.
ALTER TABLE "portal_submission"
  ADD COLUMN "portal_files" JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD CONSTRAINT "portal_submission_portal_files_chk" CHECK (jsonb_typeof("portal_files") = 'array');
