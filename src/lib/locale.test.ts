import { describe, expect, it } from "vitest";

import {
  defaultLocale,
  isSupportedLocale,
  parseAcceptLanguage,
  supportedLocales,
} from "./locale";

describe("locale helpers", () => {
  it("defines default and supported locales", () => {
    expect(defaultLocale).toBe("es");
    expect(supportedLocales).toContain("es");
    expect(supportedLocales).toContain("en");
  });

  it("validates supported locales", () => {
    expect(isSupportedLocale("es")).toBe(true);
    expect(isSupportedLocale("en")).toBe(true);
    expect(isSupportedLocale("fr")).toBe(false);
    expect(isSupportedLocale("")).toBe(false);
  });

  it("parses Accept-Language headers with quality weights and case insensitivity", () => {
    expect(parseAcceptLanguage("EN-US,en;q=0.9")).toBe("en");
    expect(parseAcceptLanguage("fr-FR,fr;q=0.9,en-GB;q=0.8,es;q=0.5")).toBe(
      "en",
    );
    expect(parseAcceptLanguage("fr-FR,es-ES;q=0.9,en;q=0.8")).toBe("es");
    expect(parseAcceptLanguage("de-DE,fr;q=0.8")).toBe("es");
    expect(parseAcceptLanguage("")).toBe("es");
  });
});
