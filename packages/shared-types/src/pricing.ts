import { z } from 'zod';
import { SUBSCRIPTION_PLANS, type SubscriptionPlan } from './enums';

/**
 * Pricing — PRD Section 10.
 *
 * Every amount is integer paise. Rupee floats do not survive arithmetic: 0.1 +
 * 0.2 is not 0.3, and a payment path is the last place to discover that.
 *
 * SEED VALUES ONLY (founder decision Q6, 2026-12-11). The live catalogue is the
 * PricingConfig document, edited by the platform owner through
 * PATCH /api/admin/pricing (audited). The API seeds it from these on first run
 * and reads only the stored document after that; no page may hardcode a price.
 */
export const GST_RATE_PERCENT = 18;

export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  /** Excluding GST. */
  pricePaise: number;
  perks: string[];
  popular?: boolean;
}

export const CREDIT_PACKS: readonly CreditPack[] = [
  {
    id: 'starter',
    name: 'Starter',
    credits: 5,
    pricePaise: 29_900,
    perks: ['5 proposals', 'Full directory access', 'Credits never expire'],
  },
  {
    id: 'growth',
    name: 'Growth',
    credits: 20,
    pricePaise: 79_900,
    perks: ['20 proposals', 'Advanced filters', 'Credits never expire'],
    popular: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    credits: 50,
    pricePaise: 149_900,
    perks: ['50 proposals', 'Advanced filters', 'Priority support'],
  },
  {
    id: 'scale',
    name: 'Scale',
    credits: 100,
    pricePaise: 249_900,
    perks: ['100 proposals', 'Priority support', 'Featured placement eligibility'],
  },
] as const;

/**
 * A pack id's shape only. Whether the pack exists is decided against the LIVE
 * catalogue (PricingConfig) at checkout — admins add and retire packs without a
 * deploy (founder decision Q6), so a compiled-in enum would refuse real packs.
 */
export const PACK_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const creditPackIdSchema = z.string().trim().regex(PACK_ID_PATTERN, 'unknown credit pack');

export const findCreditPack = (id: string): CreditPack | undefined =>
  CREDIT_PACKS.find((p) => p.id === id);

export interface PlanDefinition {
  plan: SubscriptionPlan;
  name: string;
  monthlyCredits: number;
  monthlyPricePaise: number;
  perks: string[];
}

export const SUBSCRIPTION_PLAN_DEFS: readonly PlanDefinition[] = [
  {
    plan: 'starter',
    name: 'Starter',
    monthlyCredits: 25,
    monthlyPricePaise: 89_900,
    perks: ['25 credits every month', 'Full directory access'],
  },
  {
    plan: 'growth',
    name: 'Growth',
    monthlyCredits: 75,
    monthlyPricePaise: 199_900,
    perks: ['75 credits every month', 'Advanced filters', 'Analytics'],
  },
  {
    plan: 'scale',
    name: 'Scale',
    monthlyCredits: 200,
    monthlyPricePaise: 449_900,
    perks: ['200 credits every month', 'Featured placement eligibility', 'Priority support'],
  },
] as const;

export const findPlan = (plan: string): PlanDefinition | undefined =>
  SUBSCRIPTION_PLAN_DEFS.find((p) => p.plan === plan);

export const planSchema = z.enum(SUBSCRIPTION_PLANS);

/**
 * Escrow convenience fee — CLAUDE.md Rule 4.
 *
 * FLAT, not a percentage. Rule 4 forbids taking a cut of a completed deal's
 * value; a percentage fee on `deal.amount` would be exactly that wearing a
 * different name. This is a fixed charge for the service of holding funds, and
 * it applies only when both sides opt in.
 */
export const ESCROW_FEE_PAISE = 9_900;

/** GST is added on top of the listed price, in paise, rounded to the nearest paisa. */
export function withGst(subtotalPaise: number): {
  subtotalPaise: number;
  gstPaise: number;
  totalPaise: number;
  gstRate: number;
} {
  if (!Number.isInteger(subtotalPaise) || subtotalPaise < 0) {
    throw new RangeError('withGst: subtotal must be a non-negative integer paise value');
  }
  const gstPaise = Math.round((subtotalPaise * GST_RATE_PERCENT) / 100);
  return {
    subtotalPaise,
    gstPaise,
    totalPaise: subtotalPaise + gstPaise,
    gstRate: GST_RATE_PERCENT,
  };
}

export const formatPaise = (paise: number): string =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(paise / 100);
