"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatPaise = exports.ESCROW_FEE_PAISE = exports.planSchema = exports.findPlan = exports.SUBSCRIPTION_PLAN_DEFS = exports.findCreditPack = exports.creditPackIdSchema = exports.CREDIT_PACKS = exports.GST_RATE_PERCENT = void 0;
exports.withGst = withGst;
const zod_1 = require("zod");
const enums_1 = require("./enums");
/**
 * Pricing — PRD Section 10.
 *
 * Every amount is integer paise. Rupee floats do not survive arithmetic: 0.1 +
 * 0.2 is not 0.3, and a payment path is the last place to discover that.
 *
 * These are the seed values. Admin-editable pricing lands in Sprint 7; when it
 * does, the API must read the stored config and these become defaults only.
 */
exports.GST_RATE_PERCENT = 18;
exports.CREDIT_PACKS = [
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
];
exports.creditPackIdSchema = zod_1.z.enum(['starter', 'growth', 'scale']);
const findCreditPack = (id) => exports.CREDIT_PACKS.find((p) => p.id === id);
exports.findCreditPack = findCreditPack;
exports.SUBSCRIPTION_PLAN_DEFS = [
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