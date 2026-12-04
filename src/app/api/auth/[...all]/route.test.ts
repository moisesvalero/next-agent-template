import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockHandlerPost, mockHandlerGet } = vi.hoisted(() => ({
  mockHandlerPost: vi.fn(),
  mockHandlerGet: vi.fn(),
}));

vi.mock("better-auth/next-js", () => ({
  toNextJsHandler: () => ({
    GET: mockHandlerGet,
    POST: mockHandlerPost,
  }),
}));

vi.mock("@/lib/auth/server", () => ({
  auth: {
    handler: vi.fn(),
  },
}));

import { POST } from "./route";

describe("POST /api/auth/[...all] rate limiting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHandlerPost.mockResolvedValue(
      new Response(JSON.stringify({ ok: true })),
    );
  });

  it("enforces rate limit with 429 and Retry-After headers per client IP", async () => {
    const ip = `198.51.100.${Math.floor(Math.random() * 200) + 10}`;

    for (let i = 0; i < 20; i += 1) {
      const res = await POST(
        new Request("http://localhost/api/auth/sign-in/email", {
          method: "POST",
          headers: { "x-forwarded-for": ip },
        }),
      );
      expect(res.status).toBe(200);
    }

    const blocked = await POST(
      new Request("http://localhost/api/auth/sign-in/email", {
        method: "POST",
        headers: { "x-forwarded-for": ip },
      }),
    );

    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThanOrEqual(
      1,
    );
    expect(blocked.headers.get("x-ratelimit-remaining")).toBe("0");
    expect(mockHandlerPost).toHaveBeenCalledTimes(20);
  });
});
