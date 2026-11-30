BEGIN;

CREATE SEQUENCE public.lead_number_seq AS bigint;
CREATE SEQUENCE public.case_number_seq AS bigint;
CREATE SEQUENCE public.user_number_seq AS bigint;

-- Start after the last existing display number, or at 1 for an empty table.
LOCK TABLE public.leads, public.cases, public.users IN SHARE ROW EXCLUSIVE MODE;
SELECT setval('public.lead_number_seq', coalesce(max(substring(id from '^L-([0-9]+)$')::bigint), 0) + 1, false) FROM public.leads;
SELECT setval('public.case_number_seq', coalesce(max(substring(id from '^C-([0-9]+)$')::bigint), 0) + 1, false) FROM public.cases;
SELECT setval('public.user_number_seq', coalesce(max(substring(id from '^U-([0-9]+)$')::bigint), 0) + 1, false) FROM public.users;

CREATE INDEX issues_case_reported_idx ON public.issues (case_id, reported_at DESC, id DESC);
CREATE INDEX payment_details_sent_case_idx ON public.payment_details_sent (case_id);
CREATE INDEX leads_open_mobile_idx ON public.leads ((regexp_replace(mobile, '[^0-9]', '', 'g'))) WHERE status = 'open';

-- A separate server login. Provision its password outside migrations.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'urjacon_runtime') THEN
    CREATE ROLE urjacon_runtime LOGIN NOINHERIT NOCREATEDB NOCREATEROLE;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO urjacon_runtime;

DO $$
DECLARE
  t text;
  s record;
  readable constant text[] := ARRAY['steps'];
  writable constant text[] := ARRAY[
    'users', 'masters', 'page_default_assignees', 'leads', 'call_tracker', 'quotation',
    'cases', 'case_steps', 'attachments', 'payment_details_sent', 'issues', 'assign_work',
    'document_receive', 'document_verification', 'login_pmsg', 'name_correction', 'owner_change',
    'make_agreement', 'survey_list', 'payment_work_start', 'jansamarth', 'bank_file_ready',
    'phs_loan_decision', 'bank_70_percent', 'down_payment', '90_percent_payment_received',
    'check_for_approval', 'subsidy_cheque_docs', 'accounts_cash_receipt', 'dispatch', 'cash_dispatch',
    'assign_installer', 'installation_pending', 'bill_dcr', 'portal_submission', 'inspection_filing',
    'je_site_inspection', 'plant_commissioning', 'portal_approval', 'final_30_percent_file',
    'final_30_percent_received', 'subsidy_redeem', 'subsidy_disbursal', 'cheque_deposit',
    'balance_clearance', 'warranty_handover', 'suggestion_data'
  ];
  deletable constant text[] := ARRAY[
    'users', 'page_default_assignees', 'leads', 'call_tracker', 'quotation',
    'cases', 'attachments', 'payment_details_sent', 'issues'
  ];
  revoked text;
BEGIN
  revoked := 'PUBLIC';
  FOR t IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    revoked := revoked || ', ' || quote_ident(t);
  END LOOP;

  FOREACH t IN ARRAY readable || writable || ARRAY['hold_codes', 'audit_log', '_prisma_migrations'] LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %s', t, revoked);
    IF t = ANY(readable) THEN
      EXECUTE format('GRANT SELECT ON TABLE public.%I TO urjacon_runtime', t);
      EXECUTE format('CREATE POLICY urjacon_runtime_read ON public.%I FOR SELECT TO urjacon_runtime USING (true)', t);
    ELSIF t = ANY(writable) THEN
      EXECUTE format('GRANT SELECT, INSERT, UPDATE ON TABLE public.%I TO urjacon_runtime', t);
      IF t = ANY(deletable) THEN
        EXECUTE format('GRANT DELETE ON TABLE public.%I TO urjacon_runtime', t);
      END IF;
      -- Next.js authorizes individual users; the runtime role is reserved for the server.
      EXECUTE format('CREATE POLICY urjacon_runtime_access ON public.%I FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true)', t);
    END IF;
  END LOOP;

  FOR s IN
    SELECT seq.relname, owner.relname AS owner_table
    FROM pg_class seq
    LEFT JOIN pg_depend d ON d.classid = 'pg_class'::regclass AND d.objid = seq.oid
      AND d.refclassid = 'pg_class'::regclass AND d.deptype IN ('a', 'i')
    LEFT JOIN pg_class owner ON owner.oid = d.refobjid
    WHERE seq.relnamespace = 'public'::regnamespace AND seq.relkind = 'S'
      AND (owner.relname = ANY(writable || ARRAY['audit_log', 'hold_codes'])
        OR seq.relname IN ('lead_number_seq', 'case_number_seq', 'user_number_seq'))
  LOOP
    EXECUTE format('REVOKE ALL ON SEQUENCE public.%I FROM %s', s.relname, revoked);
    IF s.owner_table IS DISTINCT FROM 'hold_codes' THEN
      EXECUTE format('GRANT USAGE ON SEQUENCE public.%I TO urjacon_runtime', s.relname);
    END IF;
  END LOOP;
END $$;

GRANT INSERT ON public.audit_log TO urjacon_runtime;
CREATE POLICY urjacon_runtime_audit_insert ON public.audit_log FOR INSERT TO urjacon_runtime WITH CHECK (true);

COMMIT;
