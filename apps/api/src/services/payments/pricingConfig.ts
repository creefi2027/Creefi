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
}

export async function findLivePack(id: string): Promise<LivePack | undefined> {
  const config = await getPricingConfig();
  return config.creditPacks.find((p) => p.id === id);
}

export async function findLivePlan(plan: string) {
  const config = await getPricingConfig();
  return config.plans.find((p) => p.plan === plan);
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
