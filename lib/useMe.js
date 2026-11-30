"use client";
import { useSyncExternalStore } from "react";

// The signed-in user ({ id, username, name, role }), fetched once and shared.
// Hydration always starts from null (same as the server render), then shows the
// cached user, so a page never renders differently on the server and the client.
let cache = null;
let inflight = null;
const listeners = new Set();
let failures = 0;

function load() {
  inflight ??= fetch("/api/auth/me")
    .then(async (r) => {
      if (r.status === 401) {
        window.location.assign("/login"); // session ended
        return null;
      }
      // A server error or a dev-server restart can answer with an empty body: try again instead of crashing.
      if (!r.ok) throw new Error(`status ${r.status}`);
      cache = await r.json();
      failures = 0;
      listeners.forEach((notify) => notify());
      return cache;
    })
    .catch((error) => {
      inflight = null;
      failures += 1;
      console.warn(`Could not load the signed-in user (${error.message}), retrying.`);
      if (failures <= 5) setTimeout(() => { if (!cache && listeners.size) load(); }, 2000 * failures);
      return null;
    });
}

function subscribe(notify) {
  listeners.add(notify);
  if (!cache) load();
  return () => listeners.delete(notify);
}

export function useMe() {
  return useSyncExternalStore(subscribe, () => cache, () => null);
}
