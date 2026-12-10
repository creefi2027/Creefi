import { z } from 'zod';
import { SUBSCRIPTION_PLANS, type SubscriptionPlan } from './enums';

/**
 * Pricing — PRD Section 10.
 *
 * Every amount is integer paise. Rupee floats do not survive arithmetic: 0.1 +
 * 0.2 is not 0.3, and a payment path is the last place to discover that.
 *
 * These are the seed values. Admin-editable pricing lands in Sprint 7; when it
 * does, the API must read the stored config and these become defaults only.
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
    credits: 10,
    pricePaise: 99_900,
    perks: ['10 proposals', 'Full directory access'],
  },
  {
    id: 'growth',
    name: 'Growth',
    credits: 50,
    pricePaise: 399_900,
    perks: ['50 proposals', 'Advanced filters', 'Priority support'],
    popular: true,
  },
  {
    id: 'scale',
    name: 'Scale',
    credits: 150,
    pricePaise: 999_900,
    perks: ['150 proposals', 'Advanced filters', 'Featured placements'],
  },
] as const;

export const creditPackIdSchema = z.enum(['starter', 'growth', 'scale']);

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
    monthlyCredits: 15,
    monthlyPricePaise: 129_900,
    perks: ['15 credits every month', 'Full directory access'],
  },
  {
    plan: 'growth',
    name: 'Growth',
    monthlyCredits: 60,
    monthlyPricePaise: 449_900,
    perks: ['60 credits every month', 'Advanced filters', 'Analytics'],
  },
  {
    plan: 'scale',
    name: 'Scale',
    monthlyCredits: 200,
    monthlyPricePaise: 1_199_900,
    perks: ['200 credits every month', 'Featured placements', 'Priority support'],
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
