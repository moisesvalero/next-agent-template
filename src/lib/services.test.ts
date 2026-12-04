import { describe, expect, it } from "vitest";

import { parseEnv } from "./env";
import {
  getBetterAuthConfig,
  getPaymentConfig,
  getSanityConfig,
  getSupabaseConfig,
} from "./services";

describe("service config helpers", () => {
  const emptyEnv = parseEnv({});

  it("reports Supabase as disabled when credentials are missing", () => {
    expect(getSupabaseConfig(emptyEnv)).toMatchObject({
      enabled: false,
      reason:
        "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY",
    });
  });

  it("reports Supabase as enabled when credentials are provided", () => {
    const configured = parseEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
    });
    expect(getSupabaseConfig(configured)).toEqual({
      enabled: true,
      url: "https://example.supabase.co",
    });
  });

  it("reports Sanity as disabled when project config is missing", () => {
    expect(getSanityConfig(emptyEnv)).toMatchObject({
      enabled: false,
      reason:
        "Missing NEXT_PUBLIC_SANITY_PROJECT_ID or NEXT_PUBLIC_SANITY_DATASET",
    });
  });

  it("reports Better Auth as disabled when database or secret is missing or too short", () => {
    expect(getBetterAuthConfig(emptyEnv)).toMatchObject({
      enabled: false,
      reason: "Missing DATABASE_URL or BETTER_AUTH_SECRET",
    });

    const shortSecretEnv = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
      BETTER_AUTH_SECRET: "too-short",
    });
    expect(getBetterAuthConfig(shortSecretEnv)).toMatchObject({
      enabled: false,
      reason: "BETTER_AUTH_SECRET must be at least 32 characters",
    });

    const validAuthEnv = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
      BETTER_AUTH_SECRET: "a".repeat(32),
    });
    expect(getBetterAuthConfig(validAuthEnv)).toMatchObject({
      enabled: true,
    });
  });

  it("reports Payment provider config according to active provider", () => {
    expect(getPaymentConfig(emptyEnv)).toMatchObject({
      enabled: false,
      reason: "Missing POLAR_ACCESS_TOKEN",
    });

    const stripeEnv = parseEnv({
      PAYMENT_PROVIDER: "stripe",
      STRIPE_SECRET_KEY: "sk_test_123",
    });
    expect(getPaymentConfig(stripeEnv)).toEqual({
      enabled: true,
    });
  });
});
