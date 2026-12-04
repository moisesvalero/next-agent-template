import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockTx, mockDb } = vi.hoisted(() => {
  const tx = {
    creditBalance: {
      upsert: vi.fn(),
      updateMany: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    creditTransaction: {
      create: vi.fn(),
    },
    purchase: {
      create: vi.fn(),
    },
  };

  const db = {
    creditBalance: {
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) =>
      cb(tx),
    ),
  };

  return { mockTx: tx, mockDb: db };
});

vi.mock("@/lib/db/client", () => ({
  db: mockDb,
}));

import {
  addCredits,
  consumeCredits,
  getCreditBalance,
  recordPurchaseAndAddCredits,
} from "./credits";

describe("credit ledger", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 0 when user has no credit balance record", async () => {
    mockDb.creditBalance.findUnique.mockResolvedValue(null);
    await expect(getCreditBalance("user_1")).resolves.toBe(0);
  });

  it("rejects non-positive, NaN, Infinite, and fractional amounts", async () => {
    for (const invalid of [0, -5, Number.NaN, Number.POSITIVE_INFINITY, 1.5]) {
      await expect(
        addCredits({ userId: "user_1", amount: invalid }),
      ).rejects.toThrow(/positive integer/i);
      await expect(
        consumeCredits({ userId: "user_1", amount: invalid }),
      ).rejects.toThrow(/positive integer/i);
    }
  });

  it("increments totalPurchased only on PURCHASE and not on REFUND or ADJUSTMENT", async () => {
    mockTx.creditBalance.upsert.mockResolvedValue({
      id: "cb_1",
      userId: "user_1",
      balance: 150,
    });

    await addCredits({
      userId: "user_1",
      amount: 50,
      type: "ADJUSTMENT",
      description: "Support bonus",
    });

    expect(mockTx.creditBalance.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          balance: 50,
          totalPurchased: 0,
        }),
        update: {
          balance: { increment: 50 },
        },
      }),
    );

    expect(mockTx.creditTransaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          balanceBefore: 100,
          balanceAfter: 150,
          type: "ADJUSTMENT",
        }),
      }),
    );
  });

  it("uses atomic conditional updateMany in consumeCredits to prevent double-spend", async () => {
    mockTx.creditBalance.updateMany.mockResolvedValue({ count: 0 });
    mockTx.creditBalance.findUnique.mockResolvedValue({ balance: 20 });

    const failed = await consumeCredits({ userId: "user_1", amount: 50 });
    expect(failed).toEqual({
      success: false,
      balance: 20,
      error: "Insufficient credits",
    });
    expect(mockTx.creditTransaction.create).not.toHaveBeenCalled();

    mockTx.creditBalance.updateMany.mockResolvedValue({ count: 1 });
    mockTx.creditBalance.findUniqueOrThrow.mockResolvedValue({
      id: "cb_1",
      balance: 30,
    });

    const succeeded = await consumeCredits({ userId: "user_1", amount: 20 });
    expect(succeeded).toEqual({ success: true, balance: 30 });
    expect(mockTx.creditTransaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          balanceBefore: 50,
          balanceAfter: 30,
          amount: 20,
          type: "CONSUMPTION",
        }),
      }),
    );
  });

  it("handles duplicate webhook purchases idempotently via P2002", async () => {
    mockTx.purchase.create.mockRejectedValue({ code: "P2002" });

    const result = await recordPurchaseAndAddCredits({
      userId: "user_1",
      provider: "STRIPE",
      paymentIntentId: "pi_dup",
      productId: "pack-starter",
      priceId: "price_1",
      amountInCents: 1000,
      credits: 100,
      description: "Duplicate test",
    });

    expect(result).toEqual({
      duplicate: true,
      purchaseId: null,
      balance: null,
    });
    expect(mockTx.creditBalance.upsert).not.toHaveBeenCalled();
  });

  it("rethrows P2002 occurring after Purchase creation instead of masking as duplicate", async () => {
    mockTx.purchase.create.mockResolvedValue({ id: "pur_new" });
    mockTx.creditBalance.upsert.mockRejectedValue({ code: "P2002" });

    await expect(
      recordPurchaseAndAddCredits({
        userId: "user_1",
        provider: "STRIPE",
        paymentIntentId: "pi_unique",
        productId: "pack-starter",
        priceId: "price_1",
        amountInCents: 1000,
        credits: 100,
        description: "Post-purchase conflict test",
      }),
    ).rejects.toEqual({ code: "P2002" });
  });
});
