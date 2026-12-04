"use client";

import {
  adminClient,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// In the browser, omit baseURL so Better Auth automatically uses the active
// origin (works seamlessly across localhost, production, and preview URLs).
const baseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const authClient = createAuthClient({
  baseURL,
  plugins: [adminClient(), organizationClient(), twoFactorClient()],
});

export const {
  signIn,
  signOut,
  signUp,
  useSession,
  organization,
  twoFactor,
  admin,
} = authClient;
