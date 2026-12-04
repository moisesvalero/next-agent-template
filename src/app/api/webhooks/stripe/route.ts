import { NextResponse } from "next/server";
import { z } from "zod";

import { env } from "@/lib/env";
import {
  findCreditPackById,
  findCreditPackByStripePriceId,
} from "@/lib/payments/catalog";
import { recordPurchaseAndAddCredits } from "@/lib/payments/credits";
import { verifyStripeWebhookSignature } from "@/lib/payments/stripe-signature";
import { recordAuditLog } from "@/lib/security/audit";

const stripeCheckoutEventSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  data: z.object({
    object: z
      .object({
        id: z.string().min(1),
        payment_status: z.string().optional(),
        payment_intent: z.string().nullable().optional(),
        amount_total: z.number().int().nonnegative().nullable().optional(),
        currency: z.string().nullable().optional(),
        metadata: z.record(z.string(), z.string()).nullable().optional(),
      })
      .passthrough(),
  }),
});

const PAID_CHECKOUT_EVENTS = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
]);

export async function POST(req: Request) {
  const secret = env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Stripe webhook secret not configured" },
      { status: 500 },
    );
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 },
    );
  }

  const rawBody = await req.text();
  if (!verifyStripeWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json(
      { error: "Invalid Stripe webhook signature" },
      { status: 401 },
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 },
    );
  }

  const parsedEvent = stripeCheckoutEventSchema.safeParse(parsedJson);
  if (!parsedEvent.success) {
    return NextResponse.json(
      { error: "Invalid Stripe event payload" },
      { status: 400 },
    );
  }

  const event = parsedEvent.data;
  if (!PAID_CHECKOUT_EVENTS.has(event.type)) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const session = event.data.object;
  if (session.payment_status !== "paid") {
    return NextResponse.json({ received: true, ignored: true });
  }

  const userId = session.metadata?.userId?.trim() ?? "";
  const packId = session.metadata?.packId?.trim() ?? "";
  const priceId = session.metadata?.priceId?.trim() ?? "";

  const pack =
    findCreditPackByStripePriceId(priceId) ?? findCreditPackById(packId);

  if (!userId || !pack) {
    return NextResponse.json(
      { error: "Missing valid userId or recognized credit pack" },
      { status: 400 },
    );
  }

  try {
    const paymentIntentId = session.payment_intent || session.id;
    const result = await recordPurchaseAndAddCredits({
      userId,
      provider: "STRIPE",
      paymentIntentId,
      productId: pack.id,
      priceId: priceId || pack.stripePriceId || pack.id,
      amountInCents: session.amount_total ?? pack.priceInCents,
      currency: session.currency ?? "usd",
      credits: pack.credits,
      description: `Stripe checkout session: ${session.id}`,
      metadata: {
        eventId: event.id,
        sessionId: session.id,
        packId: pack.id,
      },
    });

    if (!result.duplicate) {
      await recordAuditLog({
        userId,
        action: "credits.purchase.completed",
        entity: "purchase",
        entityId: result.purchaseId,
        metadata: {
          provider: "STRIPE",
          sessionId: session.id,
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
    console.error("Stripe webhook processing error:", error);
    return NextResponse.json(
      { error: "Internal error processing webhook" },
      { status: 500 },
    );
  }
}
