import {
  CREDIT_PACKS,
  ESCROW_FEE_PAISE,
  GST_RATE_PERCENT,
  SUBSCRIPTION_PLAN_DEFS,
} from '@creefi/shared-types';
import { PricingConfig, type PricingConfigDoc } from '../../models/PricingConfig';

/**
 * The live pricing catalogue.
 *
 * Reads the admin-editable singleton, seeding it from the shared-types
 * constants on first call. Those constants are defaults, not prices — once this
 * document exists it is the only thing the payment path may consult.
 */
export async function getPricingConfig(): Promise<PricingConfigDoc> {
  const existing = await PricingConfig.findOne({ key: 'singleton' });
  if (existing) return existing;

  return PricingConfig.create({
    key: 'singleton',
    creditPacks: CREDIT_PACKS.map((p) => ({
      id: p.id,
      name: p.name,
      credits: p.credits,
      pricePaise: p.pricePaise,
      ...(p.popular ? { popular: true } : {}),
    })),
    plans: SUBSCRIPTION_PLAN_DEFS.map((p) => ({
      plan: p.plan,
      monthlyCredits: p.monthlyCredits,
      monthlyPricePaise: p.monthlyPricePaise,
    })),
    escrowFeePaise: ESCROW_FEE_PAISE,
    gstRatePercent: GST_RATE_PERCENT,
  });
}

export interface LivePack {
  id: string;
  name: string;
  credits: number;
  pricePaise: number;
  popular?: boolean;
}

export async function findLivePack(id: string): Promise<LivePack | undefined> {
  const config = await getPricingConfig();
  return config.creditPacks.find((p) => p.id === id);
}

export async function findLivePlan(plan: string) {
  const config = await getPricingConfig();
  return config.plans.find((p) => p.plan === plan);
}

/**
 * The public storefront view of the live catalogue: prices from the stored
 * config, GST-inclusive totals, and marketing perks from code (copy, not price).
 * A pack the admin added that code has no copy for gets plain generated perks.
 */
export async function publicCatalogue() {
  const config = await getPricingConfig();
  const gross = (paise: number) => paise + Math.round((paise * config.gstRatePercent) / 100);
  const packCopy = (id: string) => CREDIT_PACKS.find((p) => p.id === id);
  const planCopy = (plan: string) => SUBSCRIPTION_PLAN_DEFS.find((p) => p.plan === plan);
  const anyPopular = config.creditPacks.some((p) => p.popular !== undefined);

  return {
    packs: config.creditPacks.map((p) => ({
      id: p.id,
      name: p.name,
      credits: p.credits,
      pricePaise: p.pricePaise,
      perks: packCopy(p.id)?.perks ?? [`${p.credits} proposals`, 'Full directory access'],
      popular: anyPopular ? p.popular === true : (packCopy(p.id)?.popular ?? false),
      totalPaise: gross(p.pricePaise),
    })),
    plans: config.plans.map((p) => ({
      plan: p.plan,
      name: planCopy(p.plan)?.name ?? p.plan,
      monthlyCredits: p.monthlyCredits,
      monthlyPricePaise: p.monthlyPricePaise,
      perks: planCopy(p.plan)?.perks ?? [`${p.monthlyCredits} credits every month`],
      totalPaise: gross(p.monthlyPricePaise),
    })),
    escrowFeePaise: config.escrowFeePaise,
    gstRate: config.gstRatePercent,
    updatedAt: config.updatedAt.toISOString(),
  };
}

/** GST from the live rate, not the compiled-in one. */
export async function liveWithGst(subtotalPaise: number) {
  if (!Number.isInteger(subtotalPaise) || subtotalPaise < 0) {
    throw new RangeError('liveWithGst: subtotal must be a non-negative integer paise value');
  }
  const { gstRatePercent } = await getPricingConfig();
  const gstPaise = Math.round((subtotalPaise * gstRatePercent) / 100);

  return {
    subtotalPaise,
    gstPaise,
    totalPaise: subtotalPaise + gstPaise,
    gstRate: gstRatePercent,
  };
}
