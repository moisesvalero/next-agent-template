import Link from "next/link";

import { Button } from "@/components/ui/button";
import { locales } from "@/dictionaries/locales";
import { getRequestLocale } from "@/lib/locale";

export default async function NotFound() {
  const locale = await getRequestLocale();
  const t = locales[locale].notFound;

  return (
    <main className="bg-background text-foreground flex min-h-screen items-center justify-center px-6 py-16">
      <div className="border-border bg-card max-w-md rounded-xl border p-8 text-center shadow-xs">
        <p className="text-primary font-mono text-sm font-semibold">404</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{t.title}</h1>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          {t.description}
        </p>
        <div className="mt-6 flex justify-center">
          <Button asChild>
            <Link href="/">{t.backHome}</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
