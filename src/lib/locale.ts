import { cookies, headers } from "next/headers";
import { cache } from "react";

import { locales } from "@/dictionaries/locales";

export type Locale = keyof typeof locales;

export const defaultLocale: Locale = "es";
export const supportedLocales: Locale[] = Object.keys(locales) as Locale[];

export function isSupportedLocale(locale: string): locale is Locale {
  return supportedLocales.includes(locale as Locale);
}

export function parseAcceptLanguage(acceptLanguage: string): Locale {
  if (!acceptLanguage.trim()) {
    return defaultLocale;
  }

  const candidates = acceptLanguage
    .split(",")
    .map((entry, index) => {
      const [rawTag, ...params] = entry.trim().split(";");
      const tag = rawTag?.trim().toLowerCase() ?? "";
      const qParam = params
        .map((p) => p.trim().toLowerCase())
        .find((p) => p.startsWith("q="));
      const parsedQ = qParam ? Number.parseFloat(qParam.slice(2)) : 1;
      const q = Number.isFinite(parsedQ) ? parsedQ : 0;
      return { tag, q, index };
    })
    .filter((item) => item.tag.length > 0 && item.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);

  for (const candidate of candidates) {
    const baseLang = candidate.tag.split("-")[0] ?? "";
    if (isSupportedLocale(baseLang)) {
      return baseLang;
    }
  }

  return defaultLocale;
}

export const getRequestLocale = cache(async (): Promise<Locale> => {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get("NEXT_LOCALE")?.value;

  if (localeCookie && isSupportedLocale(localeCookie)) {
    return localeCookie;
  }

  const acceptLanguage = (await headers()).get("accept-language") ?? "";
  return parseAcceptLanguage(acceptLanguage);
});
