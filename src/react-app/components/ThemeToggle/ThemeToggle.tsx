import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../lib/theme-context";
import "./ThemeToggle.css";

interface ThemeToggleProps {
  className?: string;
}

/**
 * Compact light/dark switch for the global header.
 *
 * Rendered as a native button with `role="switch"`, so assistive technology
 * announces the current theme through `aria-checked` instead of relying on
 * colour alone. Both icons stay mounted; the active one cross-fades, rotates
 * and scales, and the thumb slides to the active side.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark theme"
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={`theme-toggle${isDark ? " is-dark" : " is-light"}${
        className ? ` ${className}` : ""
      }`}
      onClick={toggleTheme}
    >
      <span className="theme-toggle__track" aria-hidden="true">
        <span className="theme-toggle__thumb">
          <Sun className="theme-toggle__icon theme-toggle__icon--sun" />
          <Moon className="theme-toggle__icon theme-toggle__icon--moon" />
        </span>
      </span>
    </button>
  );
}
