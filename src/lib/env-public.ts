import { z } from "zod";

const emptyToUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    schema,
  );

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: emptyToUndefined(
    z.url().default("https://next-agent-template.vercel.app"),
  ),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: emptyToUndefined(
    z.string().min(1).optional(),
  ),
  NEXT_PUBLIC_SUPABASE_URL: emptyToUndefined(z.url().optional()),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: emptyToUndefined(z.string().min(1).optional()),
  NEXT_PUBLIC_SANITY_PROJECT_ID: emptyToUndefined(z.string().min(1).optional()),
  NEXT_PUBLIC_SANITY_DATASET: emptyToUndefined(z.string().min(1).optional()),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

function parsePublicEnv(
  source: Record<string, string | undefined> = {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SANITY_PROJECT_ID: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    NEXT_PUBLIC_SANITY_DATASET: process.env.NEXT_PUBLIC_SANITY_DATASET,
  },
): PublicEnv {
  return publicEnvSchema.parse(source);
}

export const publicEnv: PublicEnv = parsePublicEnv();
