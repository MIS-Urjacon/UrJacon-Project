-- AlterTable
ALTER TABLE "assign_work" ADD COLUMN     "assigned_by_id" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "bp_sc_number" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "customer_name" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "page_default_assignees" ADD COLUMN     "sort_order" INTEGER NOT NULL DEFAULT 0;

