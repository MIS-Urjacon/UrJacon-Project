-- Lead form: Connection Type (Commercial / Domestic) is its own field; Product Type (product_interested) is On-grid / Hybrid only.
ALTER TABLE "leads" ADD COLUMN "connection_type" TEXT NOT NULL DEFAULT '';
-- Earlier leads that held "Commercial" in product_interested keep it as their connection type.
UPDATE "leads" SET "connection_type" = 'Commercial', "product_interested" = '' WHERE "product_interested" = 'Commercial';
ALTER TABLE "leads" DROP CONSTRAINT "leads_product_interested_chk";
ALTER TABLE "leads"
  ADD CONSTRAINT "leads_product_interested_chk" CHECK (product_interested IN ('', 'Hybrid', 'On-grid')),
  ADD CONSTRAINT "leads_connection_type_chk" CHECK (connection_type IN ('', 'Commercial', 'Domestic'));
