import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const AUTH_POST_RATE_LIMIT = {
  limit: 20,
  windowMs: 60_000,
};

export async function GET(req: Request) {
  const handler = toNextJsHandler(auth.handler);
  return handler.GET(req);
}

export async function POST(req: Request) {
  const clientIp = getClientIp(req);
  const rate = checkRateLimit(`auth:post:${clientIp}`, AUTH_POST_RATE_LIMIT);

  if (!rate.allowed) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((rate.resetAt - Date.now()) / 1000),
    );
    return NextResponse.json(
      { error: "Too many authentication requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
          "X-RateLimit-Limit": String(AUTH_POST_RATE_LIMIT.limit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(rate.resetAt / 1000)),
        },
      },
    );
  }

  const handler = toNextJsHandler(auth.handler);
  return handler.POST(req);
}
