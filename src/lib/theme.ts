import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { THEME_COOKIE_NAME, type ThemePreference } from "@/lib/theme-constants";

export const getRequestTheme = cache(async (): Promise<ThemePreference> => {
  const cookieStore = await cookies();
  const themeCookie = cookieStore.get(THEME_COOKIE_NAME)?.value;

  if (themeCookie === "light" || themeCookie === "dark") {
    return themeCookie;
  }

  return "system";
});
