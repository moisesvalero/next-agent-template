import crypto from "node:crypto";

import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockEnv, mockRecordPurchase, mockAuditLog, mockValidateEvent } =
  vi.hoisted(() => ({
    mockEnv: {
      POLAR_WEBHOOK_SECRET: "polar_whsec_test_secret_1234567890",
    },
    mockRecordPurchase: vi.fn(),
    mockAuditLog: vi.fn(),
    mockValidateEvent: vi.fn(),
  }));

vi.mock("@/lib/env", () => ({
  env: mockEnv,
}));

vi.mock("@/lib/payments/credits", () => ({
  recordPurchaseAndAddCredits: mockRecordPurchase,
}));

vi.mock("@/lib/security/audit", () => ({
  recordAuditLog: mockAuditLog,
}));

vi.mock("@polar-sh/sdk/webhooks", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@polar-sh/sdk/webhooks")>();
  return {
    ...actual,
    validateEvent: mockValidateEvent,
  };
});

import { WebhookVerificationError } from "@polar-sh/sdk/webhooks";

import { POST } from "./route";

function signStandardWebhook(
  body: string,
  secret: string,
): Record<string, string> {
  const id = "msg_test_1";
  const timestamp = String(Math.floor(Date.now() / 1000));
  const sig = crypto
    .createHmac("sha256", Buffer.from(secret, "utf-8"))
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");

  return {
    "webhook-id": id,
    "webhook-timestamp": timestamp,
    "webhook-signature": `v1,${sig}`,
  };
}

describe("POST /api/webhooks/polar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnv.POLAR_WEBHOOK_SECRET = "polar_whsec_test_secret_1234567890";
  });

  it("rejects invalid webhook signatures with 401", async () => {
    mockValidateEvent.mockImplementation(() => {
      throw new WebhookVerificationError("Invalid signature");
    });

    const res = await POST(
      new Request("http://localhost/api/webhooks/polar", {
        method: "POST",
        headers: { "webhook-signature": "v1,forged" },
        body: JSON.stringify({ type: "order.paid" }),
      }),
    );

    expect(res.status).toBe(401);
    expect(mockRecordPurchase).not.toHaveBeenCalled();
  });

  it("ignores non-order.paid events such as checkout.updated", async () => {
    mockValidateEvent.mockReturnValue({
      type: "checkout.updated",
      data: { id: "chk_1" },
    });

    const body = JSON.stringify({ type: "checkout.updated" });
    const res = await POST(
      new Request("http://localhost/api/webhooks/polar", {
        method: "POST",
        headers: signStandardWebhook(body, mockEnv.POLAR_WEBHOOK_SECRET),
        body,
      }),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true, ignored: true });
    expect(mockRecordPurchase).not.toHaveBeenCalled();
  });

  it("records purchase idempotently using server catalog on verified order.paid", async () => {
    mockValidateEvent.mockReturnValue({
      type: "order.paid",
      data: {
        id: "ord_123",
        paid: true,
        productId: "prod_unknown",
        checkoutId: "chk_123",
        totalAmount: 4000,
        currency: "usd",
        metadata: {
          userId: "user_99",
          packId: "pack-pro",
          credits: 999999,
        },
      },
    });

    mockRecordPurchase.mockResolvedValue({
      duplicate: false,
      purchaseId: "pur_polar_1",
      balance: 500,
    });

    const body = JSON.stringify({ type: "order.paid" });
    const res = await POST(
      new Request("http://localhost/api/webhooks/polar", {
        method: "POST",
        headers: signStandardWebhook(body, mockEnv.POLAR_WEBHOOK_SECRET),
        body,
      }),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true, duplicate: false });
    expect(mockRecordPurchase).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user_99",
        provider: "POLAR",
        paymentIntentId: "ord_123",
        credits: 500, // Resolved from pack-pro, never from metadata.credits
      }),
    );
    expect(mockAuditLog).toHaveBeenCalledOnce();
  });

  it("skips audit log on idempotent duplicate order.paid events", async () => {
    mockValidateEvent.mockReturnValue({
      type: "order.paid",
      data: {
        id: "ord_dup",
        paid: true,
        productId: "prod_unknown",
        checkoutId: "chk_dup",
        totalAmount: 1000,
        currency: "usd",
        metadata: { userId: "user_99", packId: "pack-starter" },
      },
    });
    mockRecordPurchase.mockResolvedValue({
      duplicate: true,
      purchaseId: null,
      balance: null,
    });

    const body = JSON.stringify({ type: "order.paid" });
    const res = await POST(
      new Request("http://localhost/api/webhooks/polar", {
        method: "POST",
        headers: signStandardWebhook(body, mockEnv.POLAR_WEBHOOK_SECRET),
        body,
      }),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true, duplicate: true });
    expect(mockAuditLog).not.toHaveBeenCalled();
  });
});
