import "server-only";

import { z } from "zod";

import { publicEnvSchema } from "@/lib/env-public";

const emptyToUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    schema,
  );

const envSchema = publicEnvSchema.extend({
  DATABASE_URL: emptyToUndefined(z.string().min(1).optional()),
  BETTER_AUTH_SECRET: emptyToUndefined(z.string().min(1).optional()),
  BETTER_AUTH_URL: emptyToUndefined(z.url().optional()),
  GITHUB_CLIENT_ID: emptyToUndefined(z.string().min(1).optional()),
  GITHUB_CLIENT_SECRET: emptyToUndefined(z.string().min(1).optional()),
  GOOGLE_CLIENT_ID: emptyToUndefined(z.string().min(1).optional()),
  GOOGLE_CLIENT_SECRET: emptyToUndefined(z.string().min(1).optional()),
  PAYMENT_PROVIDER: emptyToUndefined(
    z.enum(["polar", "stripe"]).default("polar"),
  ),
  POLAR_ACCESS_TOKEN: emptyToUndefined(z.string().min(1).optional()),
  POLAR_WEBHOOK_SECRET: emptyToUndefined(z.string().min(1).optional()),
  POLAR_SERVER: emptyToUndefined(
    z.enum(["sandbox", "production"]).default("sandbox"),
  ),
  STRIPE_SECRET_KEY: emptyToUndefined(z.string().min(1).optional()),
  STRIPE_WEBHOOK_SECRET: emptyToUndefined(z.string().min(1).optional()),
  SANITY_API_READ_TOKEN: emptyToUndefined(z.string().min(1).optional()),
  TRUSTED_PROXY_HOPS: emptyToUndefined(
    z.coerce.number().int().min(0).max(10).default(1),
  ),
  UNSUBSCRIBE_HMAC_SECRET: emptyToUndefined(z.string().min(32).optional()),
});

export type ServerEnv = z.infer<typeof envSchema>;

export function parseEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnv {
  return envSchema.parse({
    NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL,
    DATABASE_URL: source.DATABASE_URL,
    BETTER_AUTH_SECRET: source.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: source.BETTER_AUTH_URL,
    GITHUB_CLIENT_ID: source.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: source.GITHUB_CLIENT_SECRET,
    GOOGLE_CLIENT_ID: source.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: source.GOOGLE_CLIENT_SECRET,
    PAYMENT_PROVIDER: source.PAYMENT_PROVIDER,
    POLAR_ACCESS_TOKEN: source.POLAR_ACCESS_TOKEN,
    POLAR_WEBHOOK_SECRET: source.POLAR_WEBHOOK_SECRET,
    POLAR_SERVER: source.POLAR_SERVER,
    STRIPE_SECRET_KEY: source.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: source.STRIPE_WEBHOOK_SECRET,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
      source.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SANITY_PROJECT_ID: source.NEXT_PUBLIC_SANITY_PROJECT_ID,
    NEXT_PUBLIC_SANITY_DATASET: source.NEXT_PUBLIC_SANITY_DATASET,
    SANITY_API_READ_TOKEN: source.SANITY_API_READ_TOKEN,
    TRUSTED_PROXY_HOPS: source.TRUSTED_PROXY_HOPS,
    UNSUBSCRIBE_HMAC_SECRET: source.UNSUBSCRIBE_HMAC_SECRET,
  });
}

export const env: ServerEnv = parseEnv();
