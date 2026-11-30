export const TABLE_PAGE_SIZES = [100, 500, 1000];

export function readTableQuery(request) {
  const params = new URL(request.url).searchParams;
  const requestedSize = Number(params.get("pageSize"));
  const pageSize = TABLE_PAGE_SIZES.includes(requestedSize) ? requestedSize : TABLE_PAGE_SIZES[0];
  return {
    params,
    page: Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1),
    pageSize,
    query: (params.get("q") || "").trim(),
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

export function applyTableQuery(rows, params, query, fields) {
  const optionField = params.get("optionField");
  const optionQuery = (params.get("optionQ") || "").trim().toLowerCase();
  return rows.filter((row) =>
    Object.entries(fields).every(([key, get]) => {
      const wanted = params.get(`filter.${key}`);
      return !wanted || String(get(row) ?? "") === wanted;
    }) && (!optionQuery || !fields[optionField] || String(fields[optionField](row) ?? "").toLowerCase().includes(optionQuery))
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
