export const TABLE_PAGE_SIZES = [25, 100, 500];
export const DEFAULT_PAGE_SIZE = TABLE_PAGE_SIZES[0];

export function readTableQuery(request) {
  const params = new URL(request.url).searchParams;
  const requestedSize = Number(params.get("pageSize"));
  const pageSize = TABLE_PAGE_SIZES.includes(requestedSize) ? requestedSize : DEFAULT_PAGE_SIZE;
  return {
    params,
    page: Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1),
    pageSize,
    query: (params.get("q") || "").trim(),
    optionsOnly: params.get("optionsOnly") === "1",
  };
}

function collect(value, out, depth = 0) {
  if (value == null || depth > 6) return;
  if (typeof value === "string") {
    if (!value.startsWith("/api/files/") && value.length < 400) out.push(value);
  } else if (typeof value === "number") out.push(String(value));
  else if (Array.isArray(value)) value.forEach((item) => collect(item, out, depth + 1));
  else if (typeof value === "object") Object.values(value).forEach((item) => collect(item, out, depth + 1));
}

export function matchesTableQuery(row, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const values = [];
  collect(row, values);
  const haystack = values.join(" \n ").toLowerCase();
  return words.every((word) => haystack.includes(word));
}

export function tableFilterOptions(rows, fields) {
  return Object.fromEntries(Object.entries(fields).map(([key, get]) => [
    key,
    [...new Set(rows.map((row) => String(get(row) ?? "")).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
  ]));
}

export function requestedFilterFields(params, fields) {
  const key = params.get("optionField");
  return Object.hasOwn(fields, key) ? { [key]: fields[key] } : {};
}

export function sqlTableFilters(sql, { params, query }, columns) {
  const exact = Object.entries(columns).map(([key, column]) => {
    const value = params.get(`filter.${key}`);
    return value ? sql`and ${sql(column)} = ${value}` : sql``;
  });
  const [optionColumn] = Object.values(requestedFilterFields(params, columns));
  const optionQuery = (params.get("optionQ") || "").trim().toLowerCase();
  const option = optionColumn && optionQuery ? sql`and strpos(lower(${sql(optionColumn)}), ${optionQuery}) > 0` : sql``;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const search = words.length
    ? sql`and not exists (select 1 from unnest(${words}::text[]) as word where strpos(search_text, word) = 0)`
    : sql``;
  return sql`${exact} ${option} ${search}`;
}

export function applyTableQuery(rows, params, query, fields) {
  const [getOption] = Object.values(requestedFilterFields(params, fields));
  const optionQuery = (params.get("optionQ") || "").trim().toLowerCase();
  return rows.filter((row) =>
    Object.entries(fields).every(([key, get]) => {
      const wanted = params.get(`filter.${key}`);
      return !wanted || String(get(row) ?? "") === wanted;
    }) && (!optionQuery || !getOption || String(getOption(row) ?? "").toLowerCase().includes(optionQuery))
      && matchesTableQuery(row, query)
  );
}

export function paginatedTable(rows, { page, pageSize, counts, filterFields, filterOptions, extra = {} }) {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);
  return {
    ...extra,
    rows: pageRows,
    total,
    page: currentPage,
    pageSize,
    pages,
    counts,
    // Keep dropdown payloads bounded to the rows actually shown on this page.
    filterOptions: filterFields ? tableFilterOptions(pageRows, filterFields) : filterOptions,
  };
}
