-- The imported Excel data is the Lead form's BP SC Number suggestion data: table discom_consumers -> suggestion_data.
-- Only names change; rows, RLS and constraints stay.
ALTER TABLE "discom_consumers" RENAME TO "suggestion_data";
ALTER TABLE "suggestion_data" RENAME CONSTRAINT "discom_consumers_pkey" TO "suggestion_data_pkey";
ALTER TABLE "suggestion_data" RENAME CONSTRAINT "discom_consumers_required_chk" TO "suggestion_data_required_chk";
ALTER INDEX "discom_consumers_bp_prefix_idx" RENAME TO "suggestion_data_bp_prefix_idx";
