import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { siteConfig } from "@/config/site";
import { locales } from "@/dictionaries/locales";
import { getRequestLocale } from "@/lib/locale";
import {
  createOrganizationJsonLd,
  createPageMetadata,
  createSoftwareApplicationJsonLd,
  createWebsiteJsonLd,
} from "@/lib/seo";

const commands = ["pnpm run dev", "pnpm run agent:skills", "pnpm run verify"];

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const t = locales[locale];

  return createPageMetadata({
    title: t.metaTitle,
    description: t.description,
    path: "/",
    locale,
  });
}

export default async function Home() {
  const locale = await getRequestLocale();
  const t = locales[locale];

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-end gap-2 px-6 pt-6 sm:px-10">
        <ThemeToggle
          switchToDarkLabel={t.theme.switchToDark}
          switchToLightLabel={t.theme.switchToLight}
        />
        <LanguageSwitcher currentLocale={locale} />
      </header>

      <main className="flex flex-1 flex-col">
        <JsonLd data={createWebsiteJsonLd(locale)} />
        <JsonLd data={createOrganizationJsonLd()} />
        <JsonLd data={createSoftwareApplicationJsonLd()} />

        <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10 px-6 py-12 sm:px-10">
          <div className="max-w-3xl space-y-6">
            <p className="text-primary flex items-center gap-2 text-sm font-medium tracking-[0.18em] uppercase">
              <Sparkles className="size-4" aria-hidden="true" />
              {t.baseTemplate}
            </p>
            <h1 className="text-4xl font-semibold tracking-normal text-balance sm:text-6xl">
              {t.title}
            </h1>
            <p className="text-muted-foreground max-w-2xl text-lg leading-8">
              {t.description}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild>
                <a href={`${siteConfig.repositoryUrl}/generate`}>
                  {t.createProject}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={`${siteConfig.repositoryUrl}#readme`}>
                  {t.readReadme}
                </a>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/dashboard">{t.dashboardCta}</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
            <div className="border-border bg-card text-card-foreground rounded-lg border p-6 shadow-xs">
              <h2 className="text-lg font-semibold">{t.includes}</h2>
              <ul className="text-muted-foreground mt-5 grid gap-3 text-sm sm:grid-cols-2">
                {t.checklist.map((item) => (
                  <li key={item} className="flex gap-3">
                    <CheckCircle2
                      className="text-primary mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-6 text-zinc-50 shadow-xs">
              <h2 className="text-lg font-semibold">{t.firstCommands}</h2>
              <div className="mt-5 space-y-3 font-mono text-sm">
                {commands.map((command) => (
                  <div
                    key={command}
                    className="rounded-md border border-white/10 bg-white/5 px-3 py-2"
                  >
                    {command}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
