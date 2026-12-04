"use client";

import { Moon, Sun } from "lucide-react";

import { THEME_COOKIE_NAME, type ThemePreference } from "@/lib/theme-constants";

interface ThemeToggleProps {
  switchToDarkLabel: string;
  switchToLightLabel: string;
}

function getSystemPrefersDark(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function readCurrentThemeFromDom(): ThemePreference {
  const { classList } = document.documentElement;
  if (classList.contains("dark")) {
    return "dark";
  }
  if (classList.contains("light")) {
    return "light";
  }
  return "system";
}

function writeThemeCookie(theme: ThemePreference) {
  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";

  if (theme === "system") {
    document.cookie = `${THEME_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax${secureFlag}`;
    return;
  }

  document.cookie = `${THEME_COOKIE_NAME}=${theme}; path=/; max-age=31536000; SameSite=Lax${secureFlag}`;
}

function applyThemeToDocument(theme: ThemePreference) {
  const root = document.documentElement;
  root.classList.remove("dark", "light");
  if (theme === "dark" || theme === "light") {
    root.classList.add(theme);
  }

  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  if (meta) {
    meta.content = theme === "system" ? "light dark" : theme;
  }
}

export function ThemeToggle({
  switchToDarkLabel,
  switchToLightLabel,
}: ThemeToggleProps) {
  const toggleTheme = () => {
    const current = readCurrentThemeFromDom();
    const systemIsDark = getSystemPrefersDark();
    const currentlyDark =
      current === "dark" || (current === "system" && systemIsDark);
    const target: "light" | "dark" = currentlyDark ? "light" : "dark";
    const systemScheme: "light" | "dark" = systemIsDark ? "dark" : "light";

    // Revert to system preference when target matches OS so future OS switches still apply.
    const nextTheme: ThemePreference =
      target === systemScheme ? "system" : target;

    applyThemeToDocument(nextTheme);
    writeThemeCookie(nextTheme);
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring focus-visible:ring-offset-background inline-flex size-9 items-center justify-center rounded-full border shadow-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <span className="inline-flex dark:hidden">
        <Moon className="size-4" aria-hidden="true" />
        <span className="sr-only">{switchToDarkLabel}</span>
      </span>
      <span className="hidden dark:inline-flex">
        <Sun className="size-4" aria-hidden="true" />
        <span className="sr-only">{switchToLightLabel}</span>
      </span>
    </button>
  );
}
