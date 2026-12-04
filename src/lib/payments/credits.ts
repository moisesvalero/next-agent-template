import "server-only";

import type { PaymentProvider, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";

export interface ConsumeCreditsParams {
  userId: string;
  amount: number;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface AddCreditsParams {
  userId: string;
  amount: number;
  description?: string;
  type?: "PURCHASE" | "ADJUSTMENT" | "REFUND";
  metadata?: Record<string, unknown>;
}

export interface RecordPurchaseAndAddCreditsParams {
  userId: string;
  provider: PaymentProvider;
  paymentIntentId: string;
  productId: string;
  priceId: string;
  amountInCents: number;
  currency?: string;
  credits: number;
  description: string;
  metadata?: Record<string, unknown>;
}

function assertPositiveInteger(amount: number, fieldName = "Credit amount") {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error(`${fieldName} must be a positive integer`);
  }
}

function serializeMetadata(
  metadata?: Record<string, unknown>,
): Prisma.InputJsonValue | undefined {
  if (!metadata) {
    return undefined;
  }
  return JSON.parse(JSON.stringify(metadata)) as Prisma.InputJsonValue;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export async function getCreditBalance(userId: string): Promise<number> {
  const record = await db.creditBalance.findUnique({
    where: { userId },
  });

  return record ? record.balance : 0;
}

export async function addCredits({
  userId,
  amount,
  description = "Credits purchase",
  type = "PURCHASE",
  metadata,
}: AddCreditsParams) {
  assertPositiveInteger(amount);

  return db.$transaction(async (tx) => {
    const isPurchase = type === "PURCHASE";

    // Atomic row-level increment avoids lost updates under concurrent writes.
    const creditBalance = await tx.creditBalance.upsert({
      where: { userId },
      create: {
        userId,
        balance: amount,
        totalPurchased: isPurchase ? amount : 0,
        totalConsumed: 0,
      },
      update: {
        balance: { increment: amount },
        ...(isPurchase ? { totalPurchased: { increment: amount } } : {}),
      },
    });

    const balanceAfter = creditBalance.balance;
    const balanceBefore = balanceAfter - amount;

    await tx.creditTransaction.create({
      data: {
        balanceId: creditBalance.id,
        type,
        amount,
        balanceBefore,
        balanceAfter,
        description,
        metadata: serializeMetadata(metadata),
      },
    });

    return creditBalance;
  });
}

export async function consumeCredits({
  userId,
  amount,
  description = "Service consumption",
  metadata,
}: ConsumeCreditsParams): Promise<{
  success: boolean;
  balance: number;
  error?: string;
}> {
  assertPositiveInteger(amount);

  return db.$transaction(async (tx) => {
    // Conditional atomic UPDATE prevents TOCTOU double-spend and negative balances.
    const updatedCount = await tx.creditBalance.updateMany({
      where: {
        userId,
        balance: { gte: amount },
      },
      data: {
        balance: { decrement: amount },
        totalConsumed: { increment: amount },
      },
    });

    if (updatedCount.count === 0) {
      const current = await tx.creditBalance.findUnique({
        where: { userId },
      });
      return {
        success: false,
        balance: current ? current.balance : 0,
        error: "Insufficient credits",
      };
    }

    // Row lock from updateMany is held until transaction commit, so balance is exact.
    const updated = await tx.creditBalance.findUniqueOrThrow({
      where: { userId },
    });

    const balanceAfter = updated.balance;
    const balanceBefore = balanceAfter + amount;

    await tx.creditTransaction.create({
      data: {
        balanceId: updated.id,
        type: "CONSUMPTION",
        amount,
        balanceBefore,
        balanceAfter,
        description,
        metadata: serializeMetadata(metadata),
      },
    });

    return {
      success: true,
      balance: balanceAfter,
    };
  });
}

export async function recordPurchaseAndAddCredits({
  userId,
  provider,
  paymentIntentId,
  productId,
  priceId,
  amountInCents,
  currency = "usd",
  credits,
  description,
  metadata,
}: RecordPurchaseAndAddCreditsParams): Promise<
  | { duplicate: true; purchaseId: null; balance: null }
  | { duplicate: false; purchaseId: string; balance: number }
> {
  assertPositiveInteger(credits, "Credits");
  if (!Number.isSafeInteger(amountInCents) || amountInCents < 0) {
    throw new Error("Purchase amount must be a non-negative integer");
  }

  let purchaseCreated = false;

  try {
    return await db.$transaction(async (tx) => {
      const purchase = await tx.purchase.create({
        data: {
          userId,
          provider,
          paymentIntentId,
          productId,
          priceId,
          amount: amountInCents,
          currency: currency.toLowerCase(),
          status: "COMPLETED",
          metadata: serializeMetadata(metadata),
        },
      });
      purchaseCreated = true;

      const creditBalance = await tx.creditBalance.upsert({
        where: { userId },
        create: {
          userId,
          balance: credits,
          totalPurchased: credits,
          totalConsumed: 0,
        },
        update: {
          balance: { increment: credits },
          totalPurchased: { increment: credits },
        },
      });

      const balanceAfter = creditBalance.balance;
      const balanceBefore = balanceAfter - credits;

      await tx.creditTransaction.create({
        data: {
          balanceId: creditBalance.id,
          type: "PURCHASE",
          amount: credits,
          balanceBefore,
          balanceAfter,
          description,
          metadata: serializeMetadata({
            ...metadata,
            purchaseId: purchase.id,
            provider,
            paymentIntentId,
          }),
        },
      });

      return {
        duplicate: false as const,
        purchaseId: purchase.id,
        balance: balanceAfter,
      };
    });
  } catch (error) {
    // Only treat P2002 as an idempotent duplicate when it occurred on Purchase creation.
    if (!purchaseCreated && isUniqueConstraintError(error)) {
      return {
        duplicate: true,
        purchaseId: null,
        balance: null,
      };
    }
    throw error;
  }
}
