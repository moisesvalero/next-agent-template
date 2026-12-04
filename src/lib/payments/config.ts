import "server-only";

import { env } from "@/lib/env";

export const paymentConfig = {
  provider: env.PAYMENT_PROVIDER,
  polar: {
    accessToken: env.POLAR_ACCESS_TOKEN ?? "",
    webhookSecret: env.POLAR_WEBHOOK_SECRET ?? "",
    server: env.POLAR_SERVER,
  },
  stripe: {
    secretKey: env.STRIPE_SECRET_KEY ?? "",
    webhookSecret: env.STRIPE_WEBHOOK_SECRET ?? "",
    publishableKey: env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "",
  },
};
