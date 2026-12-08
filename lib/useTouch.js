"use client";
import { useSyncExternalStore } from "react";

// Phones and tablets (and any narrow screen, such as a desktop browser in mobile view): true. Used to offer a
// "Camera" button next to every image upload.
const QUERY = "(pointer: coarse), (max-width: 767px)";
const subscribe = (notify) => {
  const query = window.matchMedia?.(QUERY);
  query?.addEventListener?.("change", notify);
  return () => query?.removeEventListener?.("change", notify);
};
const snapshot = () => (window.matchMedia?.(QUERY).matches ?? false) || (navigator.maxTouchPoints ?? 0) > 0;

export function useCameraDevice() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
