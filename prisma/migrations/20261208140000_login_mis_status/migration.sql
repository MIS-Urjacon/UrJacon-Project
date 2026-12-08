-- Login MIS: the portal Status of the consumer, as written in the uploaded file.
ALTER TABLE "login_mis" ADD COLUMN "status" TEXT NOT NULL DEFAULT '';
