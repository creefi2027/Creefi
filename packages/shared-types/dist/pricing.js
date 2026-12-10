"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatPaise = exports.ESCROW_FEE_PAISE = exports.planSchema = exports.findPlan = exports.SUBSCRIPTION_PLAN_DEFS = exports.findCreditPack = exports.creditPackIdSchema = exports.PACK_ID_PATTERN = exports.CREDIT_PACKS = exports.GST_RATE_PERCENT = void 0;
exports.withGst = withGst;
const zod_1 = require("zod");
const enums_1 = require("./enums");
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
exports.GST_RATE_PERCENT = 18;
exports.CREDIT_PACKS = [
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
];
/**
 * A pack id's shape only. Whether the pack exists is decided against the LIVE
 * catalogue (PricingConfig) at checkout — admins add and retire packs without a
 * deploy (founder decision Q6), so a compiled-in enum would refuse real packs.
 */
exports.PACK_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;
exports.creditPackIdSchema = zod_1.z.string().trim().regex(exports.PACK_ID_PATTERN, 'unknown credit pack');
const findCreditPack = (id) => exports.CREDIT_PACKS.find((p) => p.id === id);
exports.findCreditPack = findCreditPack;
exports.SUBSCRIPTION_PLAN_DEFS = [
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
];
const findPlan = (plan) => exports.SUBSCRIPTION_PLAN_DEFS.find((p) => p.plan === plan);
exports.findPlan = findPlan;
exports.planSchema = zod_1.z.enum(enums_1.SUBSCRIPTION_PLANS);
/**
 * Escrow convenience fee — CLAUDE.md Rule 4.
 *
 * FLAT, not a percentage. Rule 4 forbids taking a cut of a completed deal's
 * value; a percentage fee on `deal.amount` would be exactly that wearing a
 * different name. This is a fixed charge for the service of holding funds, and
 * it applies only when both sides opt in.
 */
exports.ESCROW_FEE_PAISE = 9_900;
/** GST is added on top of the listed price, in paise, rounded to the nearest paisa. */
function withGst(subtotalPaise) {
    if (!Number.isInteger(subtotalPaise) || subtotalPaise < 0) {
        throw new RangeError('withGst: subtotal must be a non-negative integer paise value');
    }
    const gstPaise = Math.round((subtotalPaise * exports.GST_RATE_PERCENT) / 100);
    return {
        subtotalPaise,
        gstPaise,
        totalPaise: subtotalPaise + gstPaise,
        gstRate: exports.GST_RATE_PERCENT,
    };
}
const formatPaise = (paise) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
}).format(paise / 100);
exports.formatPaise = formatPaise;
//# sourceMappingURL=pricing.js.map