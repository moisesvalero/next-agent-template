import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { parseEnv } from "./env";

describe("env", () => {
  it("provides safe defaults when variables are absent", () => {
    const parsed = parseEnv({});

    expect(parsed.NEXT_PUBLIC_APP_URL).toBe(
      "https://next-agent-template.vercel.app",
    );
    expect(parsed.PAYMENT_PROVIDER).toBe("polar");
    expect(parsed.POLAR_SERVER).toBe("sandbox");
    expect(parsed.TRUSTED_PROXY_HOPS).toBe(1);
  });

  it("parses .env.example cleanly even with empty optional values", () => {
    const raw = readFileSync(resolve(process.cwd(), ".env.example"), "utf8");
    const envFromExample: Record<string, string> = {};

    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match) {
        envFromExample[match[1]] = match[2];
      }
    }

    const parsed = parseEnv(envFromExample);
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(parsed.NEXT_PUBLIC_SUPABASE_URL).toBeUndefined();
    expect(parsed.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBeUndefined();
    expect(parsed.NEXT_PUBLIC_SANITY_PROJECT_ID).toBeUndefined();
    expect(parsed.SANITY_API_READ_TOKEN).toBeUndefined();
  });

  it("rejects malformed non-empty URLs", () => {
    expect(() =>
      parseEnv({ NEXT_PUBLIC_SUPABASE_URL: "not-a-valid-url" }),
    ).toThrow();
  });
});
