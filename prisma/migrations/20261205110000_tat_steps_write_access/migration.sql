-- Settings > TAT saves a page's TAT in steps.tat_unit / tat_mode / tat_value. The runtime login could only read `steps`
-- (SELECT + a read policy), so saving failed with "permission denied for table steps". Allow it to UPDATE those three
-- columns only (nothing else in `steps` can be changed by the app).
GRANT UPDATE (tat_unit, tat_mode, tat_value) ON TABLE public.steps TO urjacon_runtime;
CREATE POLICY urjacon_runtime_update_tat ON public.steps FOR UPDATE TO urjacon_runtime USING (true) WITH CHECK (true);
