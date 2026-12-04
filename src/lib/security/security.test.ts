import { describe, expect, it, vi } from "vitest";

import {
  checkRateLimit,
  getClientIp,
  InMemoryRateLimitStore,
} from "./rate-limit";
import { createUnsubscribeToken, verifyUnsubscribeToken } from "./tokens";

describe("security utilities", () => {
  it("extracts client IP respecting trustedProxyHops and malformed headers", () => {
    const req = new Request("http://localhost", {
      headers: {
        "x-forwarded-for": "203.0.113.195, 70.41.3.18, 150.172.238.178, ",
      },
    });

    expect(getClientIp(req, 1)).toBe("150.172.238.178");
    expect(getClientIp(req, 2)).toBe("70.41.3.18");
    expect(getClientIp(req, 0)).toBe("127.0.0.1");

    const cfReq = new Request("http://localhost", {
      headers: {
        "cf-connecting-ip": "198.51.100.42",
        "x-forwarded-for": "10.0.0.1",
      },
    });
    // Must NOT trust cf-connecting-ip by default to prevent rate-limit spoofing on non-Cloudflare hosts
    expect(getClientIp(cfReq, 1)).toBe("10.0.0.1");
    // Only trust cf-connecting-ip when explicitly opted in
    expect(
      getClientIp(cfReq, {
        trustedProxyHops: 1,
        trustedHeader: "cf-connecting-ip",
      }),
    ).toBe("198.51.100.42");
  });

  it("enforces rate limits, edge cases, and bounded store eviction", () => {
    const store = new InMemoryRateLimitStore(2);
    const key = "ip:1";

    expect(checkRateLimit(key, { limit: 2, windowMs: 10_000, store })).toEqual(
      expect.objectContaining({ allowed: true, remaining: 1 }),
    );
    expect(checkRateLimit(key, { limit: 2, windowMs: 10_000, store })).toEqual(
      expect.objectContaining({ allowed: true, remaining: 0 }),
    );
    expect(checkRateLimit(key, { limit: 2, windowMs: 10_000, store })).toEqual(
      expect.objectContaining({ allowed: false, remaining: 0 }),
    );

    // limit <= 0 must always reject
    expect(
      checkRateLimit("ip:zero", { limit: 0, windowMs: 10_000, store }),
    ).toEqual(expect.objectContaining({ allowed: false, remaining: 0 }));

    // Bounded capacity prevents unbounded memory growth
    checkRateLimit("ip:2", { limit: 5, windowMs: 10_000, store });
    checkRateLimit("ip:3", { limit: 5, windowMs: 10_000, store });
    expect(store.size).toBeLessThanOrEqual(2);
  });

  it("creates and verifies HMAC unsubscribe tokens safely", () => {
    const secret = "test-signing-secret-with-at-least-32-chars";
    const email = "User@Example.com";
    const token = createUnsubscribeToken(email, secret);

    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(verifyUnsubscribeToken("user@example.com", token, secret)).toBe(
      true,
    );
    expect(verifyUnsubscribeToken("attacker@example.com", token, secret)).toBe(
      false,
    );
    expect(verifyUnsubscribeToken(email, "invalid-token", secret)).toBe(false);
    // Multibyte UTF-8 of same length as 64-char hex must fail cleanly
    expect(verifyUnsubscribeToken(email, "€".repeat(64), secret)).toBe(false);
  });

  it("refuses to use fallback HMAC secret in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      expect(() => createUnsubscribeToken("user@example.com")).toThrow(
        /required in production/i,
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
