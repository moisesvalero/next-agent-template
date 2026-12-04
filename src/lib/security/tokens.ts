import "server-only";

import crypto from "node:crypto";

import { env } from "@/lib/env";

const UNSUBSCRIBE_DOMAIN = "unsubscribe:v1:";
const DEV_FALLBACK_SECRET = "dev-only-unsubscribe-hmac-secret-32-chars-min";
const SHA256_HEX_RE = /^[0-9a-f]{64}$/;

function resolveHmacSecret(explicitSecret?: string): string {
  if (explicitSecret !== undefined) {
    if (explicitSecret.length < 16) {
      throw new Error("HMAC signing secret must be at least 16 characters.");
    }
    return explicitSecret;
  }

  const configured = env.UNSUBSCRIBE_HMAC_SECRET ?? env.BETTER_AUTH_SECRET;
  if (configured && configured.length >= 32) {
    return configured;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "UNSUBSCRIBE_HMAC_SECRET or BETTER_AUTH_SECRET (min 32 chars) is required in production.",
    );
  }

  return DEV_FALLBACK_SECRET;
}

export function createUnsubscribeToken(email: string, secret?: string): string {
  const normalized = email.toLowerCase().trim();
  if (!normalized) {
    throw new Error("Email is required to create an unsubscribe token.");
  }

  const signingSecret = resolveHmacSecret(secret);
  return crypto
    .createHmac("sha256", signingSecret)
    .update(`${UNSUBSCRIBE_DOMAIN}${normalized}`)
    .digest("hex");
}

export function verifyUnsubscribeToken(
  email: string,
  token: string,
  secret?: string,
): boolean {
  const normalizedEmail = email.toLowerCase().trim();
  const normalizedToken = token.toLowerCase().trim();
  if (!normalizedEmail || !SHA256_HEX_RE.test(normalizedToken)) {
    return false;
  }

  const expected = createUnsubscribeToken(normalizedEmail, secret);
  const actualBuf = Buffer.from(normalizedToken, "hex");
  const expectedBuf = Buffer.from(expected, "hex");

  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}
