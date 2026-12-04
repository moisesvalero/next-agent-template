export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  priceInCents: number;
  polarProductId?: string;
  stripePriceId?: string;
}

export const CREDIT_PACKS: readonly CreditPack[] = [
  {
    id: "pack-starter",
    name: "Starter Pack",
    credits: 100,
    priceInCents: 1000, // $10.00
  },
  {
    id: "pack-pro",
    name: "Pro Pack",
    credits: 500,
    priceInCents: 4000, // $40.00
  },
  {
    id: "pack-scale",
    name: "Scale Pack",
    credits: 2000,
    priceInCents: 12000, // $120.00
  },
] as const;

export function findCreditPackById(id?: string | null): CreditPack | undefined {
  if (!id) {
    return undefined;
  }
  return CREDIT_PACKS.find((pack) => pack.id === id);
}

export function findCreditPackByPolarProductId(
  productId?: string | null,
): CreditPack | undefined {
  if (!productId) {
    return undefined;
  }
  return CREDIT_PACKS.find((pack) => pack.polarProductId === productId);
}

export function findCreditPackByStripePriceId(
  priceId?: string | null,
): CreditPack | undefined {
  if (!priceId) {
    return undefined;
  }
  return CREDIT_PACKS.find((pack) => pack.stripePriceId === priceId);
}
