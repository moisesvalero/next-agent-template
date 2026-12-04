import {
  ArrowLeft,
  Building2,
  Coins,
  CreditCard,
  Info,
  Lock,
  ShieldCheck,
  User,
  Zap,
} from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { locales } from "@/dictionaries/locales";
import { auth } from "@/lib/auth/server";
import { getRequestLocale } from "@/lib/locale";
import { CREDIT_PACKS } from "@/lib/payments/catalog";
import { paymentConfig } from "@/lib/payments/config";
import { getCreditBalance } from "@/lib/payments/credits";
import { createPageMetadata } from "@/lib/seo";
import { getBetterAuthConfig, getPaymentConfig } from "@/lib/services";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const t = locales[locale].dashboard;

  return createPageMetadata({
    title: t.metaTitle,
    description: t.metaDescription,
    path: "/dashboard",
    noIndex: true,
    locale,
  });
}

interface DashboardViewData {
  mode: "live" | "demo";
  userRole: string;
  userEmail: string;
  emailVerified: boolean;
  organizationLabel: string;
  twoFactorEnabled: boolean;
  creditBalance: number;
}

export default async function DashboardPage() {
  const locale = await getRequestLocale();
  const rootCopy = locales[locale];
  const t = rootCopy.dashboard;

  const authConfig = getBetterAuthConfig();
  const billingConfig = getPaymentConfig();
  const providerLabel =
    paymentConfig.provider === "stripe" ? "Stripe" : "Polar";

  let viewData: DashboardViewData | null = null;

  if (authConfig.enabled) {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (session) {
      const creditBalance = await getCreditBalance(session.user.id);
      viewData = {
        mode: "live",
        userRole: session.user.role ?? "user",
        userEmail: session.user.email,
        emailVerified: Boolean(session.user.emailVerified),
        organizationLabel:
          session.session.activeOrganizationId ?? t.noActiveOrg,
        twoFactorEnabled: Boolean(session.user.twoFactorEnabled),
        creditBalance,
      };
    }
  } else {
    viewData = {
      mode: "demo",
      userRole: "user (sample)",
      userEmail: "demo@example.com",
      emailVerified: true,
      organizationLabel: "Acme Engineering (Demo)",
      twoFactorEnabled: true,
      creditBalance: 500,
    };
  }

  return (
    <div className="bg-background text-foreground min-h-screen">
      <header className="border-border bg-card border-b px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-2 rounded-sm text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>{t.backToHome}</span>
            </Link>
            <span className="text-muted-foreground" aria-hidden="true">
              /
            </span>
            <span className="font-semibold">{t.breadcrumb}</span>
          </div>

          <div className="flex items-center gap-2">
            {viewData && (
              <span className="bg-primary/10 text-primary border-primary/20 hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium sm:inline-flex">
                <Zap className="size-3.5" aria-hidden="true" />
                {viewData.mode === "live" ? t.badgeLive : t.badgeDemo}
              </span>
            )}
            <ThemeToggle
              switchToDarkLabel={rootCopy.theme.switchToDark}
              switchToLightLabel={rootCopy.theme.switchToLight}
            />
            <LanguageSwitcher currentLocale={locale} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        {!viewData ? (
          <section
            aria-labelledby="auth-required-heading"
            className="border-border bg-card mx-auto max-w-xl rounded-xl border p-8 text-center shadow-xs"
          >
            <div className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-full">
              <Lock className="size-6" aria-hidden="true" />
            </div>
            <h1
              id="auth-required-heading"
              className="mt-4 text-2xl font-bold tracking-tight"
            >
              {t.authRequiredTitle}
            </h1>
            <p className="text-muted-foreground mt-2 text-sm leading-6">
              {t.authRequiredBody}
            </p>
            <div className="mt-6 flex justify-center">
              <Button asChild variant="outline">
                <Link href="/">{t.backToHome}</Link>
              </Button>
            </div>
          </section>
        ) : (
          <>
            {viewData.mode === "demo" && (
              <div
                role="status"
                className="border-primary/30 bg-accent/60 text-accent-foreground flex items-start gap-3 rounded-xl border p-4 text-sm"
              >
                <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{t.demoBannerTitle}</p>
                  <p className="mt-0.5 opacity-90">{t.demoBannerBody}</p>
                </div>
              </div>
            )}

            <div>
              <h1 className="text-3xl font-bold tracking-tight">{t.heading}</h1>
              <p className="text-muted-foreground mt-1 text-sm">
                {t.subheading}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {/* User Profile Card */}
              <div className="border-border bg-card rounded-xl border p-6 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 text-primary rounded-lg p-2.5">
                    <User className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold">
                      {t.userSessionTitle}
                    </h2>
                    <p className="text-muted-foreground text-xs">
                      {t.userSessionSubtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-3 text-sm">
                  <div className="bg-muted/40 rounded-lg p-3">
                    <div className="text-muted-foreground text-xs">
                      {t.roleLabel}
                    </div>
                    <div className="font-medium capitalize">
                      {viewData.userRole}
                    </div>
                  </div>
                  <div className="bg-muted/40 rounded-lg p-3">
                    <div className="text-muted-foreground text-xs">
                      {t.statusLabel}
                    </div>
                    <div
                      className={
                        viewData.emailVerified
                          ? "font-medium text-emerald-700 dark:text-emerald-400"
                          : "font-medium text-amber-700 dark:text-amber-400"
                      }
                    >
                      {viewData.emailVerified
                        ? t.verifiedStatus
                        : t.unverifiedStatus}
                    </div>
                  </div>
                </div>
              </div>

              {/* Organizations / Multitenancy Card */}
              <div className="border-border bg-card rounded-xl border p-6 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 text-primary rounded-lg p-2.5">
                    <Building2 className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold">{t.orgTitle}</h2>
                    <p className="text-muted-foreground text-xs">
                      {t.orgSubtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-3 text-sm">
                  <div className="bg-muted/40 rounded-lg p-3">
                    <div className="text-muted-foreground text-xs">
                      {t.currentTeamLabel}
                    </div>
                    <div className="truncate font-medium">
                      {viewData.organizationLabel}
                    </div>
                  </div>
                  <div className="bg-muted/40 rounded-lg p-3">
                    <div className="text-muted-foreground text-xs">
                      {t.memberInvitesLabel}
                    </div>
                    <div className="truncate font-medium">
                      {viewData.userEmail}
                    </div>
                  </div>
                </div>
              </div>

              {/* Two-Factor Auth (2FA) Card */}
              <div className="border-border bg-card rounded-xl border p-6 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 text-primary rounded-lg p-2.5">
                    <ShieldCheck className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold">
                      {t.securityTitle}
                    </h2>
                    <p className="text-muted-foreground text-xs">
                      {t.securitySubtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-3 text-sm">
                  <div className="bg-muted/40 rounded-lg p-3">
                    <div className="text-muted-foreground text-xs">
                      {t.twoFactorLabel}
                    </div>
                    <div
                      className={
                        viewData.twoFactorEnabled
                          ? "font-medium text-emerald-700 dark:text-emerald-400"
                          : "text-muted-foreground font-medium"
                      }
                    >
                      {viewData.twoFactorEnabled
                        ? t.twoFactorEnabled
                        : t.twoFactorDisabled}
                    </div>
                  </div>
                  <div className="bg-muted/40 rounded-lg p-3">
                    <div className="text-muted-foreground text-xs">
                      {t.protectionLabel}
                    </div>
                    <div className="font-medium">
                      {viewData.twoFactorEnabled
                        ? t.protectionHigh
                        : t.protectionStandard}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Credit Ledger & Billing Section */}
            <div className="border-border bg-card rounded-xl border p-6 shadow-xs">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 text-primary rounded-lg p-2.5">
                    <Coins className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">{t.creditsTitle}</h2>
                    <p className="text-muted-foreground text-sm">
                      {t.creditsSubtitle} ({providerLabel}).
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-muted-foreground text-xs">
                      {t.availableBalanceLabel}
                    </div>
                    <div className="text-2xl font-bold">
                      {viewData.creditBalance} {t.creditsUnit}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <h3 className="text-sm font-semibold tracking-wide uppercase">
                  {t.packsHeading}
                </h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  {CREDIT_PACKS.map((pack) => {
                    const checkoutReady =
                      viewData.mode === "live" && billingConfig.enabled;

                    return (
                      <div
                        key={pack.id}
                        className="border-border/60 bg-muted/20 flex flex-col justify-between rounded-lg border p-4"
                      >
                        <div>
                          <div className="font-medium">{pack.name}</div>
                          <div className="text-primary mt-1 text-2xl font-bold">
                            {pack.credits}{" "}
                            <span className="text-xs font-normal">
                              {t.creditsUnit}
                            </span>
                          </div>
                          <p className="text-muted-foreground mt-1 text-xs">
                            ${(pack.priceInCents / 100).toFixed(2)}{" "}
                            {t.oneTimeLabel}
                          </p>
                        </div>

                        <div className="mt-5">
                          <Button
                            type="button"
                            variant="outline"
                            disabled
                            title={
                              checkoutReady
                                ? `${t.buyVia} ${providerLabel}`
                                : t.configureBillingHint
                            }
                            className="w-full text-xs"
                          >
                            <CreditCard
                              className="mr-1.5 size-3.5"
                              aria-hidden="true"
                            />
                            {`${t.buyVia} ${providerLabel} (${t.previewOnly})`}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
