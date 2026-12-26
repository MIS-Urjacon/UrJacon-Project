// Server side of the Assigned To / Portal / Bank Branch filters (filter.assigned, filter.portal, filter.bankBranch).
// Each returns a condition on the `scoped` rows of lib/pipelineQueries.js pageRows.
export const UNASSIGNED = "Unassigned";

// Matches what the "Assigned To" column shows: the explicit assignees, else the default assignees of the row's page.
export function assignedWhere(sql, value, users, defaults, { ids = sql`scoped.assignees`, page = sql`scoped.page_slug`, also = sql`false` } = {}) {
  if (!value) return sql``;
  const shown = sql`(case when cardinality(${ids}) > 0 then ${ids}
    else array(select jsonb_array_elements_text(coalesce(${sql.json(defaults)}::jsonb -> ${page}, '[]'::jsonb))) end)`;
  if (value === UNASSIGNED) return sql`and cardinality(${shown}) = 0`;
  const wanted = users.filter((u) => u.name.trim() === value).map((u) => u.id);
  return sql`and (${shown} && ${wanted}::text[] or (cardinality(${ids}) = 0 and ${also}))`;
}

export function portalWhere(sql, value) {
  if (!value) return sql``;
  const match = sql`m.bp_sc_number = regexp_replace(coalesce(scoped.bp_sc_number, ''), '\\s', '', 'g')`;
  if (value === "In portal") return sql`and exists (select 1 from login_mis m where ${match})`;
  return sql`and not exists (select 1 from login_mis m where ${match})`;
}

// Bank File Ready holds the bank branch; older cases kept it on File Submission in Bank.
export function bankBranchWhere(sql, value) {
  if (!value) return sql``;
  return sql`and coalesce(
    nullif(btrim((select b.bank_branch from bank_file_ready b where b.case_id = scoped.id order by b.attempt desc limit 1)), ''),
    btrim((select f.extra ->> 'bankBranch' from file_submission f where f.case_id = scoped.id order by f.attempt desc limit 1))) = ${value}`;
}
