import {
  validateEvent,
  WebhookVerificationError,
} from "@polar-sh/sdk/webhooks";
import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import {
  findCreditPackById,
  findCreditPackByPolarProductId,
} from "@/lib/payments/catalog";
import { recordPurchaseAndAddCredits } from "@/lib/payments/credits";
import { recordAuditLog } from "@/lib/security/audit";

export async function POST(req: Request) {
  const secret = env.POLAR_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Polar webhook secret not configured" },
      { status: 500 },
    );
  }

  const rawBody = await req.text();
  const headerMap: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    headerMap[key] = value;
  });

  let event: ReturnType<typeof validateEvent>;
  try {
    event = validateEvent(rawBody, headerMap, secret);
  } catch (error) {
    if (error instanceof WebhookVerificationError) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 },
      );
    }
    return NextResponse.json(
      { error: "Malformed webhook payload" },
      { status: 400 },
    );
  }

  // Only credit accounts once Polar confirms payment has completed.
  if (event.type !== "order.paid") {
    return NextResponse.json({ received: true, ignored: true });
  }

  const order = event.data;
  if (!order.paid) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const rawUserId = order.metadata?.userId;
  const userId = typeof rawUserId === "string" ? rawUserId.trim() : "";
  const rawPackId = order.metadata?.packId;
  const packId = typeof rawPackId === "string" ? rawPackId.trim() : "";

  const pack =
    findCreditPackByPolarProductId(order.productId) ??
    findCreditPackById(packId);

  if (!userId || !pack) {
    return NextResponse.json(
      { error: "Missing valid userId or recognized credit pack" },
      { status: 400 },
    );
  }

  try {
    const result = await recordPurchaseAndAddCredits({
      userId,
      provider: "POLAR",
      paymentIntentId: order.id,
      productId: order.productId ?? pack.id,
      priceId: pack.id,
      amountInCents: order.totalAmount,
      currency: order.currency,
      credits: pack.credits,
      description: `Polar order: ${order.id}`,
      metadata: {
        orderId: order.id,
        packId: pack.id,
        checkoutId: order.checkoutId,
      },
    });

    if (!result.duplicate) {
      await recordAuditLog({
        userId,
        action: "credits.purchase.completed",
        entity: "purchase",
        entityId: result.purchaseId,
        metadata: {
          provider: "POLAR",
          orderId: order.id,
          packId: pack.id,
          credits: pack.credits,
        },
      });
    }

    return NextResponse.json({
      received: true,
      duplicate: result.duplicate,
    });
  } catch (error) {
    console.error("Polar webhook processing error:", error);
    return NextResponse.json(
      { error: "Internal error processing webhook" },
      { status: 500 },
    );
  }
}
