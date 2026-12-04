import "server-only";

import { env, type ServerEnv } from "@/lib/env";

export type OptionalServiceConfig =
  | {
      enabled: true;
      url?: string;
      projectId?: string;
      dataset?: string;
    }
  | {
      enabled: false;
      reason: string;
    };

export function getSupabaseConfig(
  source: ServerEnv = env,
): OptionalServiceConfig {
  if (
    !source.NEXT_PUBLIC_SUPABASE_URL ||
    !source.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return {
      enabled: false,
      reason:
        "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY",
    };
  }

  return {
    enabled: true,
    url: source.NEXT_PUBLIC_SUPABASE_URL,
  };
}

export function getSanityConfig(
  source: ServerEnv = env,
): OptionalServiceConfig {
  if (
    !source.NEXT_PUBLIC_SANITY_PROJECT_ID ||
    !source.NEXT_PUBLIC_SANITY_DATASET
  ) {
    return {
      enabled: false,
      reason:
        "Missing NEXT_PUBLIC_SANITY_PROJECT_ID or NEXT_PUBLIC_SANITY_DATASET",
    };
  }

  return {
    enabled: true,
    projectId: source.NEXT_PUBLIC_SANITY_PROJECT_ID,
    dataset: source.NEXT_PUBLIC_SANITY_DATASET,
  };
}

export function getBetterAuthConfig(
  source: ServerEnv = env,
): OptionalServiceConfig {
  if (!source.DATABASE_URL || !source.BETTER_AUTH_SECRET) {
    return {
      enabled: false,
      reason: "Missing DATABASE_URL or BETTER_AUTH_SECRET",
    };
  }

  if (source.BETTER_AUTH_SECRET.length < 32) {
    return {
      enabled: false,
      reason: "BETTER_AUTH_SECRET must be at least 32 characters",
    };
  }

  return {
    enabled: true,
    url: source.BETTER_AUTH_URL ?? source.NEXT_PUBLIC_APP_URL,
  };
}

export function getPaymentConfig(
  source: ServerEnv = env,
): OptionalServiceConfig {
  const provider = source.PAYMENT_PROVIDER;
  if (provider === "polar") {
    if (!source.POLAR_ACCESS_TOKEN) {
      return {
        enabled: false,
        reason: "Missing POLAR_ACCESS_TOKEN",
      };
    }
    return {
      enabled: true,
      url: source.POLAR_SERVER,
    };
  }

  if (!source.STRIPE_SECRET_KEY) {
    return {
      enabled: false,
      reason: "Missing STRIPE_SECRET_KEY",
    };
  }

  return {
    enabled: true,
  };
}
