import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { siteConfig } from "@/config/site";
import { getRequestLocale } from "@/lib/locale";
import { createPageMetadata } from "@/lib/seo";
import { getRequestTheme } from "@/lib/theme";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  ...createPageMetadata(),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  metadataBase: new URL(siteConfig.url),
};

export async function generateViewport(): Promise<Viewport> {
  const theme = await getRequestTheme();
  const colorScheme =
    theme === "dark" ? "dark" : theme === "light" ? "light" : "light dark";

  return {
    colorScheme,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, theme] = await Promise.all([
    getRequestLocale(),
    getRequestTheme(),
  ]);
  const themeClass = theme === "system" ? "" : theme;

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} ${themeClass} h-full antialiased`.trim()}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
