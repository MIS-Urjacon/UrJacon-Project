-- Revert (Issues & Problems) hard deletes the visits of the pages a case is sent back over; their detail and file rows
-- go with them (ON DELETE CASCADE). The app's login could not delete case_steps before.
GRANT DELETE ON TABLE public.case_steps TO urjacon_runtime;
