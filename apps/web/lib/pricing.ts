import "server-only";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface CataloguePack {
  id: string;
  name: string;
  credits: number;
  pricePaise: number;
  totalPaise: number;
  perks: string[];
  popular: boolean;
}

export interface CataloguePlan {
  plan: "starter" | "growth" | "scale";
  name: string;
  monthlyCredits: number;
  monthlyPricePaise: number;
  totalPaise: number;
  perks: string[];
}

export interface Catalogue {
  packs: CataloguePack[];
  plans: CataloguePlan[];
  escrowFeePaise: number;
  gstRate: number;
  updatedAt?: string;
}

/**
 * The live price catalogue from GET /api/pricing (public, founder decision Q6).
 * The platform owner edits it in the admin console and it takes effect at once,
 * so it is never cached here: a page that showed yesterday's price would
 * disagree with checkout. Null when the API cannot be reached — callers show
 * "prices unavailable", never a guessed number.
 */
export async function getCatalogue(): Promise<Catalogue | null> {
  try {
    const res = await fetch(`${BASE}/api/pricing`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as Catalogue;
  } catch {
    return null;
  }
}

/** ₹1,234 for whole rupees, ₹1,234.50 otherwise. Input is integer paise. */
export function rupees(paise: number): string {
  const whole = paise % 100 === 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

/** Price per credit, rounded to the rupee, for comparing packs. */
export const perCredit = (pricePaise: number, credits: number) =>
  rupees(Math.round(pricePaise / credits / 100) * 100);
