import { z } from 'zod';
import { type SubscriptionPlan } from './enums';
/**
 * Pricing — PRD Section 10.
 *
 * Every amount is integer paise. Rupee floats do not survive arithmetic: 0.1 +
 * 0.2 is not 0.3, and a payment path is the last place to discover that.
 *
 * These are the seed values. Admin-editable pricing lands in Sprint 7; when it
 * does, the API must read the stored config and these become defaults only.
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
export declare const creditPackIdSchema: z.ZodEnum<["starter", "growth", "scale"]>;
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