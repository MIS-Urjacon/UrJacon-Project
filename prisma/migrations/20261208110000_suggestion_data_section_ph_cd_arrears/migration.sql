-- Suggestion data (Leads > Import) also keeps the BWED Billing file's SECTION_NAME (col B), Ph (col H), CD (col N),
-- TPWODL_ARR_<month> (col Z) and PRE_VESTING_ARR_<month> (col X, the Wesco arrear before vesting). All optional:
-- a file without them still imports, and existing rows keep NULL until the file is imported again.
ALTER TABLE "suggestion_data"
  ADD COLUMN "section_name" TEXT,
  ADD COLUMN "ph" TEXT,
  ADD COLUMN "cd" DOUBLE PRECISION,
  ADD COLUMN "tpwodl_arrear" DOUBLE PRECISION,
  ADD COLUMN "wesco_arrear" DOUBLE PRECISION;
