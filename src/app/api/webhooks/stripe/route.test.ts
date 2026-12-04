import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockEnv, mockRecordPurchase, mockAuditLog } = vi.hoisted(() => ({
  mockEnv: {
    STRIPE_WEBHOOK_SECRET: "whsec_test_secret_1234567890",
  },
  mockRecordPurchase: vi.fn(),
  mockAuditLog: vi.fn(),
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

import { createStripeWebhookSignature } from "@/lib/payments/stripe-signature";

import { POST } from "./route";

describe("POST /api/webhooks/stripe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnv.STRIPE_WEBHOOK_SECRET = "whsec_test_secret_1234567890";
  });

  it("rejects missing signature with 400 and forged signature with 401", async () => {
    const body = JSON.stringify({
      id: "evt_1",
      type: "checkout.session.completed",
      data: { object: { id: "cs_1" } },
    });

    const missingSigRes = await POST(
      new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        body,
      }),
    );
    expect(missingSigRes.status).toBe(400);

    const forgedSigRes = await POST(
      new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        headers: { "stripe-signature": "t=1700000000,v1=deadbeef" },
        body,
      }),
    );
    expect(forgedSigRes.status).toBe(401);
    expect(mockRecordPurchase).not.toHaveBeenCalled();
  });

  it("credits pack from server catalog on valid paid checkout event and ignores manipulated metadata.credits", async () => {
    mockRecordPurchase.mockResolvedValue({
      duplicate: false,
      purchaseId: "pur_1",
      balance: 100,
    });

    const body = JSON.stringify({
      id: "evt_paid_1",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_123",
          payment_status: "paid",
          payment_intent: "pi_123",
          amount_total: 1000,
          currency: "usd",
          metadata: {
            userId: "user_42",
            packId: "pack-starter",
            credits: "999999",
          },
        },
      },
    });
    const sig = createStripeWebhookSignature(
      body,
      mockEnv.STRIPE_WEBHOOK_SECRET,
    );

    const res = await POST(
      new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        headers: { "stripe-signature": sig },
        body,
      }),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true, duplicate: false });
    expect(mockRecordPurchase).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user_42",
        provider: "STRIPE",
        paymentIntentId: "pi_123",
        credits: 100, // From CREDIT_PACKS, never from metadata.credits
      }),
    );
    expect(mockAuditLog).toHaveBeenCalledOnce();
  });

  it("ignores unpaid checkout sessions and returns 500 on database failures", async () => {
    const unpaidBody = JSON.stringify({
      id: "evt_unpaid",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_unpaid",
          payment_status: "unpaid",
          metadata: { userId: "user_42", packId: "pack-starter" },
        },
      },
    });
    const unpaidSig = createStripeWebhookSignature(
      unpaidBody,
      mockEnv.STRIPE_WEBHOOK_SECRET,
    );

    const unpaidRes = await POST(
      new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        headers: { "stripe-signature": unpaidSig },
        body: unpaidBody,
      }),
    );
    expect(unpaidRes.status).toBe(200);
    expect(await unpaidRes.json()).toEqual({ received: true, ignored: true });
    expect(mockRecordPurchase).not.toHaveBeenCalled();

    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockRecordPurchase.mockRejectedValue(new Error("Database unavailable"));
    const paidBody = JSON.stringify({
      id: "evt_db_fail",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_fail",
          payment_status: "paid",
          metadata: { userId: "user_42", packId: "pack-starter" },
        },
      },
    });
    const paidSig = createStripeWebhookSignature(
      paidBody,
      mockEnv.STRIPE_WEBHOOK_SECRET,
    );

    const failRes = await POST(
      new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        headers: { "stripe-signature": paidSig },
        body: paidBody,
      }),
    );
    expect(failRes.status).toBe(500);
    consoleErrorSpy.mockRestore();
  });

  it("rejects expired timestamps (>300s) and skips audit log on idempotent duplicates", async () => {
    const body = JSON.stringify({
      id: "evt_dup",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_dup",
          payment_status: "paid",
          payment_intent: "pi_dup",
          metadata: { userId: "user_42", packId: "pack-starter" },
        },
      },
    });

    const staleTimestamp = Math.floor(Date.now() / 1000) - 600;
    const staleSig = createStripeWebhookSignature(
      body,
      mockEnv.STRIPE_WEBHOOK_SECRET,
      staleTimestamp,
    );
    const staleRes = await POST(
      new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        headers: { "stripe-signature": staleSig },
        body,
      }),
    );
    expect(staleRes.status).toBe(401);

    mockRecordPurchase.mockResolvedValue({
      duplicate: true,
      purchaseId: null,
      balance: null,
    });
    const freshSig = createStripeWebhookSignature(
      body,
      mockEnv.STRIPE_WEBHOOK_SECRET,
    );
    const dupRes = await POST(
      new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        headers: { "stripe-signature": freshSig },
        body,
      }),
    );
    expect(dupRes.status).toBe(200);
    expect(await dupRes.json()).toEqual({ received: true, duplicate: true });
    expect(mockAuditLog).not.toHaveBeenCalled();
  });
});
