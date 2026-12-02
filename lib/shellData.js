"use client";
import { useEffect, useSyncExternalStore } from "react";

// Small session-lifetime stores for data shared by the persistent app shell.
// A full browser refresh recreates the stores. Client-side navigation does not,
// and concurrent mounts share the same in-flight request.
function createResource(url, initialValue) {
  let value = initialValue;
  let loaded = false;
  let inflight = null;
  const listeners = new Set();

  const notify = () => listeners.forEach((listener) => listener());
  const load = ({ force = false } = {}) => {
    if (!force && loaded) return Promise.resolve(value);
    if (inflight) return inflight;
    inflight = fetch(url, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`status ${response.status}`);
        value = await response.json();
        loaded = true;
        notify();
        return value;
      })
      .catch(() => value)
      .finally(() => { inflight = null; });
    return inflight;
  };

  return {
    getSnapshot: () => value,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load,
    update(updater) {
      value = updater(value);
      loaded = true;
      notify();
    },
  };
}

const sidebarCounts = createResource("/api/sidebar-counts", {});
const assignmentNotifications = createResource("/api/assignments?mine=1", { unseen: 0, rows: [] });

function useResource(resource, enabled) {
  const value = useSyncExternalStore(resource.subscribe, resource.getSnapshot, resource.getSnapshot);
  useEffect(() => {
    if (enabled) resource.load();
  }, [enabled, resource]);
  return value;
}

export function useSidebarCounts(enabled) {
  return useResource(sidebarCounts, enabled);
}

export function refreshSidebarCounts() {
  return sidebarCounts.load({ force: true });
}

export function useAssignmentNotifications(enabled) {
  return useResource(assignmentNotifications, enabled);
}

export function refreshAssignmentNotifications() {
  return assignmentNotifications.load({ force: true });
}

export function clearAssignmentUnseen() {
  assignmentNotifications.update((current) => ({ ...current, unseen: 0 }));
}
