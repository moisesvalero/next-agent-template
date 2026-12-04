import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin, organization, twoFactor } from "better-auth/plugins";

import { db } from "@/lib/db/client";
import { env } from "@/lib/env";

const DEV_FALLBACK_SECRET = "dev-only-placeholder-secret-change-me-32-chars";

function resolveAuthSecret(): string {
  const secret = env.BETTER_AUTH_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }

  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
  if (process.env.NODE_ENV === "production" && !isBuildPhase) {
    throw new Error(
      "BETTER_AUTH_SECRET must be configured with at least 32 characters in production.",
    );
  }

  return DEV_FALLBACK_SECRET;
}

function createAuth() {
  return betterAuth({
    database: prismaAdapter(db, {
      provider: "postgresql",
    }),
    secret: resolveAuthSecret(),
    baseURL: env.BETTER_AUTH_URL ?? env.NEXT_PUBLIC_APP_URL,
    emailAndPassword: {
      enabled: true,
    },
    user: {
      additionalFields: {
        onboardingCompleted: {
          type: "boolean",
          required: false,
          defaultValue: false,
        },
        scheduledDeletionAt: {
          type: "date",
          required: false,
        },
      },
    },
    socialProviders: {
      github: {
        clientId: env.GITHUB_CLIENT_ID ?? "",
        clientSecret: env.GITHUB_CLIENT_SECRET ?? "",
        enabled: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
      },
      google: {
        clientId: env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: env.GOOGLE_CLIENT_SECRET ?? "",
        enabled: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
      },
    },
    plugins: [
      admin({
        defaultRole: "user",
      }),
      organization({
        allowUserToCreateOrganization: true,
      }),
      twoFactor({
        issuer: "NextAgentTemplate",
      }),
      nextCookies(),
    ],
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

let cachedAuth: AuthInstance | undefined;

function getAuth(): AuthInstance {
  if (!cachedAuth) {
    cachedAuth = createAuth();
  }
  return cachedAuth;
}

// Lazily initialized proxy so zero-bloat deployments without BETTER_AUTH_SECRET
// can still import this module without throwing until auth is actually invoked.
export const auth: AuthInstance = new Proxy({} as AuthInstance, {
  get(_target, prop) {
    const instance = getAuth();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

/** @public */
export type Session = AuthInstance["$Infer"]["Session"];
/** @public */
export type User = AuthInstance["$Infer"]["Session"]["user"];
