-- Settings > TAT, more types (TAT_RULE_LOGIC.md): Minutes, Working Days and Specific Time next to the old Hours / Days,
-- a choice of weekly off days (was only "Sunday off") and a Holidays list that is per state (Chhattisgarh / Odisha / both).
-- Nothing existing changes: every saved rule keeps its unit / mode / value, the Sunday-off setting becomes the weekly-off list [Sunday].

-- steps: tat_unit gets minutes + time, tat_mode gets working (working days); Specific Time keeps its own three settings.
ALTER TABLE "steps" DROP CONSTRAINT "steps_tat_unit_check";
ALTER TABLE "steps" ADD CONSTRAINT "steps_tat_unit_check" CHECK ("tat_unit" IN ('days', 'hours', 'minutes', 'time'));
ALTER TABLE "steps" DROP CONSTRAINT "steps_tat_mode_check";
ALTER TABLE "steps" ADD CONSTRAINT "steps_tat_mode_check" CHECK ("tat_mode" IN ('inside', 'outside', 'working'));
ALTER TABLE "steps" ADD COLUMN "tat_time" TEXT NOT NULL DEFAULT '17:00';          -- Specific Time: HH:MM, India time
ALTER TABLE "steps" ADD COLUMN "tat_days_after" INTEGER NOT NULL DEFAULT 0;       -- Specific Time: working days after
ALTER TABLE "steps" ADD COLUMN "tat_cutoff" BOOLEAN NOT NULL DEFAULT true;        -- Specific Time: a start past the time counts from the next day
ALTER TABLE "steps" ADD CONSTRAINT "steps_tat_time_check" CHECK ("tat_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
ALTER TABLE "steps" ADD CONSTRAINT "steps_tat_days_after_check" CHECK ("tat_days_after" >= 0);
GRANT UPDATE (tat_time, tat_days_after, tat_cutoff) ON TABLE public.steps TO urjacon_runtime;

-- working_hours: weekly off days as a bit mask (bit 0 = Sunday ... bit 6 = Saturday). sunday_off stays in step with bit 0.
ALTER TABLE "working_hours" ADD COLUMN "week_off" INTEGER NOT NULL DEFAULT 1;
UPDATE "working_hours" SET "week_off" = CASE WHEN "sunday_off" THEN 1 ELSE 0 END;
ALTER TABLE "working_hours" ADD CONSTRAINT "working_hours_week_off_check" CHECK ("week_off" >= 0 AND "week_off" < 127);

-- holidays: a one-time date or a yearly day; for one state or both. Hours / minutes / days skip them like a weekly off.
CREATE TABLE "holidays" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "holiday_date" DATE NOT NULL,
    "yearly" BOOLEAN NOT NULL DEFAULT false,
    "state" TEXT NOT NULL DEFAULT 'Both',
    CONSTRAINT "holidays_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "holidays_state_check" CHECK ("state" IN ('Both', 'Chhattisgarh', 'Odisha')),
    CONSTRAINT "holidays_date_state_key" UNIQUE ("holiday_date", "state")
);
CREATE INDEX "holidays_date_idx" ON "holidays" ("holiday_date");

ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE r text;
BEGIN
  FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.holidays FROM %I', r);
  END LOOP;
END $$;
REVOKE ALL ON TABLE public.holidays FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.holidays TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE public.holidays_id_seq TO urjacon_runtime;
CREATE POLICY urjacon_runtime_access ON public.holidays FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
