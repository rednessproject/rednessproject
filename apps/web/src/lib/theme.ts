import { create } from "zustand";

export type ThemePref = "light" | "dark" | "system";

// src/root.tsx applies the same key and attribute before first paint.
const STORAGE_KEY = "theme";

export function readPref(): ThemePref {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === "light" || stored === "dark" ? stored : "system";
}

/** `system` removes the attribute so the prefers-color-scheme media query decides. */
function apply(pref: ThemePref) {
  const root = document.documentElement;
  if (pref === "system") {
    delete root.dataset.theme;
    localStorage.removeItem(STORAGE_KEY);
  } else {
    root.dataset.theme = pref;
    localStorage.setItem(STORAGE_KEY, pref);
  }
}

type ThemeState = {
  pref: ThemePref;
  setPref: (pref: ThemePref) => void;
};

/**
 * Starts as `system`, which is what a prerendered page shows; ThemeSwitcher
 * loads the saved preference after hydration. The page colours are right from
 * the first paint either way, because they follow the data-theme attribute.
 */
export const useTheme = create<ThemeState>((set) => ({
  pref: "system",
  setPref: (pref) => {
    apply(pref);
    set({ pref });
  },
}));
