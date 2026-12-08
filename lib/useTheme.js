"use client";
import { useSyncExternalStore } from "react";

// Light / dark theme. The "dark" class on <html> is the single source of truth (set before first paint by the
// inline script in app/layout.js from localStorage); this hook reads it and flips it.
const KEY = "urjacon-theme";
const listeners = new Set();

const read = () => (document.documentElement.classList.contains("dark") ? "dark" : "light");
const subscribe = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

export function setTheme(theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try { localStorage.setItem(KEY, theme); } catch { /* private mode: the choice just lasts for this visit */ }
  listeners.forEach((notify) => notify());
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => "light");
  return { theme, toggle: () => setTheme(theme === "dark" ? "light" : "dark") };
}
