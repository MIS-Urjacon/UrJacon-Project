-- CreateTable
CREATE TABLE "discom_consumers" (
    "bp_sc_number" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "mobile_number" TEXT,
    "village" TEXT NOT NULL,

    CONSTRAINT "discom_consumers_pkey" PRIMARY KEY ("bp_sc_number")
);

-- CreateIndex
CREATE INDEX "discom_consumers_bp_prefix_idx" ON "discom_consumers"("bp_sc_number" text_pattern_ops);


-- SCNO, NAME and ADDRESS_1 of the imported file must not be empty.
ALTER TABLE "discom_consumers"
  ADD CONSTRAINT discom_consumers_required_chk CHECK (bp_sc_number <> '' AND customer_name <> '' AND village <> '');
-- Imported reference data: RLS like every table (no policies), no audit trigger (a file has ~2 lakh rows).
ALTER TABLE "discom_consumers" ENABLE ROW LEVEL SECURITY;
