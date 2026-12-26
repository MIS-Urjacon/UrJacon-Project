"use client";
import { useEffect, useState } from "react";

const NONE = { staff: [], portal: [], bankBranches: [] };

// Choices for the Assigned To / Portal / Bank Branch filters (GET /api/table-filters).
export function useFilterChoices() {
  const [choices, setChoices] = useState(NONE);
  useEffect(() => {
    fetch("/api/table-filters").then((r) => (r.ok ? r.json() : NONE)).then((j) => setChoices({ ...NONE, ...j })).catch(() => {});
  }, []);
  return choices;
}
