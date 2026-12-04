"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";

import type { Locale } from "@/lib/locale";

export function LanguageSwitcher({ currentLocale }: { currentLocale: Locale }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const toggleLocale = () => {
    const nextLocale = currentLocale === "es" ? "en" : "es";
    const secureFlag =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax${secureFlag}`;
    startTransition(() => {
      router.refresh();
    });
  };

  const label = currentLocale.toUpperCase();
  const ariaLabel =
    currentLocale === "es"
      ? `${label} — Cambiar a inglés`
      : `${label} — Switch to Spanish`;

  return (
    <button
      type="button"
      onClick={toggleLocale}
      disabled={isPending}
      className="border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring focus-visible:ring-offset-background inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
      aria-label={ariaLabel}
    >
      <Globe className="size-3.5" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
