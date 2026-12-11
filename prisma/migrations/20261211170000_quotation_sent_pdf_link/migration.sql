-- A sent quotation is kept as a PDF file in the bucket (folder Quotations); the table only holds its link. The table was empty.
ALTER TABLE "quotation_sent" DROP COLUMN "html", DROP COLUMN "snapshot";
ALTER TABLE "quotation_sent" ADD COLUMN "pdf_url" TEXT NOT NULL;
