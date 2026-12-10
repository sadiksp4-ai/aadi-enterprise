import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  applyTheme,
  readStoredTheme,
  ThemeContext,
  THEME_STORAGE_KEY,
  type Theme,
  type ThemeContextValue,
} from "./theme-context";

/** Duration of the palette cross-fade when motion is allowed. */
const TRANSITION_MS = 360;

/**
 * Site-wide theme controller.
 *
 * - Dark is the default for first-time visitors; the choice persists in
 *   localStorage under `aadi-theme`.
 * - The provider mirrors state onto `<html data-theme>` (and the `.dark`
 *   class used by the vendored `dark:` utilities).
 * - A short `theme-animating` window cross-fades surfaces only; it is skipped
 *   entirely for reduced-motion users.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readStoredTheme);
  const themeRef = useRef<Theme>(theme);

  useEffect(() => {
    themeRef.current = theme;
    applyTheme(theme);
  }, [theme]);

  const commitTheme = useCallback((next: Theme) => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!reducedMotion) root.classList.add("theme-animating");

    themeRef.current = next;
    setThemeState(next);
    applyTheme(next);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode / blocked cookies).
    }

    if (!reducedMotion) {
      window.setTimeout(() => {
        root.classList.remove("theme-animating");
      }, TRANSITION_MS);
    }
  }, []);

  const setTheme = useCallback(
    (next: Theme) => {
      if (themeRef.current !== next) commitTheme(next);
    },
    [commitTheme]
  );

  const toggleTheme = useCallback(() => {
    commitTheme(themeRef.current === "dark" ? "light" : "dark");
  }, [commitTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, isDark: theme === "dark", setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
