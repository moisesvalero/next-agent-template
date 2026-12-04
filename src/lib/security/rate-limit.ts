import "server-only";

import { env } from "@/lib/env";

export interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/** @public */
export interface RateLimitStore {
  get(key: string): RateLimitEntry | undefined;
  set(key: string, entry: RateLimitEntry): void;
  delete(key: string): void;
  clear?(): void;
}

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
  store?: RateLimitStore;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export interface ClientIpOptions {
  trustedProxyHops?: number;
  /**
   * Opt-in provider header (e.g. "cf-connecting-ip" ONLY when traffic is
   * guaranteed to enter exclusively through Cloudflare). Never trust
   * provider-specific headers unconditionally to avoid IP spoofing bypasses.
   */
  trustedHeader?: "cf-connecting-ip" | "x-real-ip";
}

/**
 * Bounded in-memory rate-limit store with periodic expiration sweep.
 * Suitable for single-instance servers, local development, and tests.
 * For multi-instance or serverless production deployments, pass a shared
 * `RateLimitStore` backed by Redis / Upstash.
 */
export class InMemoryRateLimitStore implements RateLimitStore {
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly maxEntries: number;
  private opsSinceSweep = 0;

  constructor(maxEntries = 10_000) {
    this.maxEntries = maxEntries;
  }

  get(key: string): RateLimitEntry | undefined {
    return this.store.get(key);
  }

  set(key: string, entry: RateLimitEntry): void {
    this.opsSinceSweep += 1;
    if (this.opsSinceSweep >= 256 || this.store.size >= this.maxEntries) {
      this.sweepExpired(Date.now());
      this.opsSinceSweep = 0;
    }

    // Evict oldest entry if still at capacity after sweeping expired entries.
    if (!this.store.has(key) && this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, entry);
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }

  private sweepExpired(now: number): void {
    for (const [k, v] of this.store.entries()) {
      if (v.resetAt <= now) {
        this.store.delete(k);
      }
    }
  }
}

const defaultStore = new InMemoryRateLimitStore();

export function getClientIp(
  req: Request,
  options: number | ClientIpOptions = env.TRUSTED_PROXY_HOPS,
): string {
  const trustedProxyHops =
    typeof options === "number"
      ? options
      : (options.trustedProxyHops ?? env.TRUSTED_PROXY_HOPS);
  const trustedHeader =
    typeof options === "number" ? undefined : options.trustedHeader;

  const hops = Math.max(0, Math.floor(trustedProxyHops));
  if (hops === 0) {
    return "127.0.0.1";
  }

  if (trustedHeader) {
    const providerIp = req.headers.get(trustedHeader)?.trim();
    if (providerIp) {
      return providerIp;
    }
  }

  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const ips = forwardedFor
      .split(",")
      .map((ip) => ip.trim())
      .filter(Boolean);

    if (ips.length > 0) {
      const index = Math.max(0, ips.length - hops);
      return ips[index] ?? "127.0.0.1";
    }
  }

  return "127.0.0.1";
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions = {
    limit: 60,
    windowMs: 60_000,
  },
): RateLimitResult {
  const now = Date.now();
  const store = options.store ?? defaultStore;

  if (options.limit <= 0) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: now + Math.max(0, options.windowMs),
    };
  }

  const entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    const resetAt = now + options.windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: options.limit - 1,
      resetAt,
    };
  }

  if (entry.count >= options.limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
    };
  }

  const nextEntry = { count: entry.count + 1, resetAt: entry.resetAt };
  store.set(key, nextEntry);
  return {
    allowed: true,
    remaining: options.limit - nextEntry.count,
    resetAt: entry.resetAt,
  };
}
