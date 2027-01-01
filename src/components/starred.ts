"use client";

import { useSyncExternalStore } from "react";

// Whoever followed the star link isn't asked again. Only this browser knows, and
// it can't tell whether they really starred it.
const KEY = "open-pass-star";
const listeners = new Set<() => void>();
const read = () => {
  try { return localStorage.getItem(KEY) === "yes"; } catch { return false; }
};

export function markStarred() {
  try { localStorage.setItem(KEY, "yes"); } catch { /* a private window may refuse, and then the line stays */ }
  listeners.forEach((l) => l());
}
export const useStarred = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, read, () => false);
