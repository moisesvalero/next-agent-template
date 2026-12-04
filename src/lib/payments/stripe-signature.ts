import "server-only";

import crypto from "node:crypto";

const DEFAULT_TOLERANCE_SECONDS = 300;
const HEX_64_RE = /^[0-9a-f]{64}$/i;

export interface VerifyStripeSignatureOptions {
  toleranceSeconds?: number;
  nowSeconds?: number;
}

export function createStripeWebhookSignature(
  rawBody: string,
  secret: string,
  timestampSeconds = Math.floor(Date.now() / 1000),
): string {
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${timestampSeconds}.${rawBody}`)
    .digest("hex");

  return `t=${timestampSeconds},v1=${signature}`;
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  secret: string,
  options: VerifyStripeSignatureOptions = {},
): boolean {
  if (!rawBody || !signatureHeader || !secret) {
    return false;
  }

  const parts = signatureHeader.split(",").map((part) => part.trim());
  let timestamp: number | undefined;
  const signatures: string[] = [];

  for (const part of parts) {
    const eqIdx = part.indexOf("=");
    if (eqIdx <= 0) {
      continue;
    }
    const key = part.slice(0, eqIdx).trim();
    const value = part.slice(eqIdx + 1).trim();

    if (key === "t" && /^\d+$/.test(value)) {
      timestamp = Number(value);
    } else if (key === "v1" && HEX_64_RE.test(value)) {
      signatures.push(value.toLowerCase());
    }
  }

  if (timestamp === undefined || signatures.length === 0) {
    return false;
  }

  const tolerance = options.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
  const nowSeconds = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - timestamp) > tolerance) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest();

  return signatures.some((sigHex) => {
    const candidate = Buffer.from(sigHex, "hex");
    return (
      candidate.length === expected.length &&
      crypto.timingSafeEqual(candidate, expected)
    );
  });
}
