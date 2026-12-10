import { z } from 'zod';
import { type SubscriptionPlan } from './enums';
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
export declare const GST_RATE_PERCENT = 18;
export interface CreditPack {
    id: string;
    name: string;
    credits: number;
    /** Excluding GST. */
    pricePaise: number;
    perks: string[];
    popular?: boolean;
}
export declare const CREDIT_PACKS: readonly CreditPack[];
/**
 * A pack id's shape only. Whether the pack exists is decided against the LIVE
 * catalogue (PricingConfig) at checkout — admins add and retire packs without a
 * deploy (founder decision Q6), so a compiled-in enum would refuse real packs.
 */
export declare const PACK_ID_PATTERN: RegExp;
export declare const creditPackIdSchema: z.ZodString;
export declare const findCreditPack: (id: string) => CreditPack | undefined;
export interface PlanDefinition {
    plan: SubscriptionPlan;
    name: string;
    monthlyCredits: number;
    monthlyPricePaise: number;
    perks: string[];
}
export declare const SUBSCRIPTION_PLAN_DEFS: readonly PlanDefinition[];
export declare const findPlan: (plan: string) => PlanDefinition | undefined;
export declare const planSchema: z.ZodEnum<["starter", "growth", "scale"]>;
/**
 * Escrow convenience fee — CLAUDE.md Rule 4.
 *
 * FLAT, not a percentage. Rule 4 forbids taking a cut of a completed deal's
 * value; a percentage fee on `deal.amount` would be exactly that wearing a
 * different name. This is a fixed charge for the service of holding funds, and
 * it applies only when both sides opt in.
 */
export declare const ESCROW_FEE_PAISE = 9900;
/** GST is added on top of the listed price, in paise, rounded to the nearest paisa. */
export declare function withGst(subtotalPaise: number): {
    subtotalPaise: number;
    gstPaise: number;
    totalPaise: number;
    gstRate: number;
};
export declare const formatPaise: (paise: number) => string;
//# sourceMappingURL=pricing.d.ts.map