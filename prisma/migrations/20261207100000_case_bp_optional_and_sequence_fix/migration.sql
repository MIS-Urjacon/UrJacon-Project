-- 1. A case can start without a BP SC Number: the number is optional on a lead and is then entered at Document Receive.
--    The column becomes nullable (a case with no number stores NULL, never ''); the unique index still stops two cases
--    from sharing a number (NULLs do not collide).
ALTER TABLE "cases" ALTER COLUMN "bp_sc_number" DROP NOT NULL;
ALTER TABLE "cases" DROP CONSTRAINT "cases_bp_sc_chk";
ALTER TABLE "cases" ADD CONSTRAINT "cases_bp_sc_chk" CHECK ("bp_sc_number" IS NULL OR "bp_sc_number" <> '');

-- 2. Fix the record-number sequences. The sheet migration inserted cases C-0001..C-1342 with their ids, but case_number_seq was
--    left at 999, so the next confirmed lead was given C-1000, which already exists: "duplicate key ... cases_pkey", the lead
--    never reached Document Receive. Every sequence now continues after the highest existing number.
SELECT setval('case_number_seq', GREATEST(COALESCE((SELECT MAX(SUBSTRING(id FROM 3)::int) FROM cases WHERE id ~ '^C-[0-9]+$'), 0), (SELECT last_value FROM case_number_seq)));
SELECT setval('lead_number_seq', GREATEST(COALESCE((SELECT MAX(SUBSTRING(id FROM 3)::int) FROM leads WHERE id ~ '^L-[0-9]+$'), 0), (SELECT last_value FROM lead_number_seq)));
SELECT setval('user_number_seq', GREATEST(COALESCE((SELECT MAX(SUBSTRING(id FROM 3)::int) FROM users WHERE id ~ '^U-[0-9]+$'), 0), (SELECT last_value FROM user_number_seq)));
