# Payments & Billing Module Rules

## Supported Providers

- Supports **Polar.sh** (default, Merchant of Record handling global taxes & VAT) and **Stripe**.
- Provider selection is driven by `PAYMENT_PROVIDER` env variable (`polar` or `stripe`).

## Security Prohibitions (NON-NEGOTIABLE)

- ❌ **NEVER** log or expose API secret keys (`POLAR_ACCESS_TOKEN`, `STRIPE_SECRET_KEY`).
- ❌ **NEVER** import `@/lib/payments/config` or `@/lib/payments/credits` into Client Components (`"use client"`). Use `@/lib/payments/catalog` for public pack definitions.
- ❌ **NEVER** trust payment amounts, tier names, or credit counts sent from client requests or webhook metadata — always resolve credits from `@/lib/payments/catalog`.
- ❌ **NEVER** process webhooks without cryptographic signature verification:
  - Polar: `validateEvent` from `@polar-sh/sdk/webhooks` (Standard Webhooks signature verification).
  - Stripe: `verifyStripeWebhookSignature` from `@/lib/payments/stripe-signature` (HMAC-SHA256 with replay-window validation).
- ❌ **NEVER** deduct or grant credits client-side.
- ❌ **NEVER** allow negative credit balances or non-idempotent webhook processing.
- ✅ **ALWAYS** use atomic conditional updates and `recordPurchaseAndAddCredits` inside `prisma.$transaction` to prevent race conditions and duplicate grants.

## Barrel Files Prohibition

- ❌ **NEVER** create `index.ts` barrel files in this directory. Import directly from specific files:
  - `@/lib/payments/catalog`
  - `@/lib/payments/config`
  - `@/lib/payments/credits`
  - `@/lib/payments/stripe-signature`
