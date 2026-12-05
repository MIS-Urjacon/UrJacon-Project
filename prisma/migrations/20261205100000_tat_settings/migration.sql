-- Settings > TAT. A step's TAT is a unit (days / hours), a value and, for hours, a mode (timestamp inside / outside the
-- working hours). Days are calendar days; hours are WORKING time (counted from the timestamp when it is inside working
-- hours, from the next opening when it is outside).
-- The old steps.tat_days column stays (it is not read by the app); tat_value / tat_unit are the live TAT.
ALTER TABLE "steps" ADD COLUMN "tat_unit" TEXT NOT NULL DEFAULT 'days';
ALTER TABLE "steps" ADD COLUMN "tat_value" DECIMAL(8,2) NOT NULL DEFAULT 0;
ALTER TABLE "steps" ADD COLUMN "tat_mode" TEXT NOT NULL DEFAULT 'inside';
ALTER TABLE "steps" ADD CONSTRAINT "steps_tat_unit_check" CHECK ("tat_unit" IN ('days', 'hours'));
ALTER TABLE "steps" ADD CONSTRAINT "steps_tat_mode_check" CHECK ("tat_mode" IN ('inside', 'outside'));
ALTER TABLE "steps" ADD CONSTRAINT "steps_tat_value_check" CHECK ("tat_value" >= 0);
UPDATE "steps" SET "tat_value" = "tat_days" WHERE "tat_days" > 0;

-- The working-hours clock (one row). open_minute / close_minute are minutes after midnight, India time.
CREATE TABLE "working_hours" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "open_minute" INTEGER NOT NULL DEFAULT 540,
    "close_minute" INTEGER NOT NULL DEFAULT 1080,
    "sunday_off" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "working_hours_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "working_hours_single_row" CHECK ("id" = 1),
    CONSTRAINT "working_hours_order" CHECK ("open_minute" >= 0 AND "close_minute" <= 1440 AND "open_minute" < "close_minute")
);
INSERT INTO "working_hours" ("id") VALUES (1);

-- RLS like every table: no policy for anon / authenticated; the server login urjacon_runtime gets its own.
ALTER TABLE public.working_hours ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE r text;
BEGIN
  FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.working_hours FROM %I', r);
  END LOOP;
END $$;
REVOKE ALL ON TABLE public.working_hours FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.working_hours TO urjacon_runtime;
CREATE POLICY urjacon_runtime_access ON public.working_hours FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
