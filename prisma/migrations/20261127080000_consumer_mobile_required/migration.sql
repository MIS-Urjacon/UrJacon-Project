-- MOBILE_NO is required too: every imported consumer has a mobile number.
ALTER TABLE "discom_consumers" ALTER COLUMN "mobile_number" SET NOT NULL;
ALTER TABLE "discom_consumers" DROP CONSTRAINT discom_consumers_required_chk;
ALTER TABLE "discom_consumers"
  ADD CONSTRAINT discom_consumers_required_chk
  CHECK (bp_sc_number <> '' AND customer_name <> '' AND village <> '' AND mobile_number <> '');
