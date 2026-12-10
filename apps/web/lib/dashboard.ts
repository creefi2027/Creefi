import type { BarDatum } from "@/components/dashboard/widgets";

const TZ = "Asia/Kolkata";

/** Calendar day in IST, so a 23:30 proposal lands on the day the user saw it. */
export const dayKey = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-CA", { timeZone: TZ });

export const shortDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: TZ });

/**
 * Bucket rows into the last `days` IST days. `solid(row)` decides which part of
 * the column a row counts toward; everything else goes to the hatched part.
 */
export function lastDays<T extends { createdAt: string }>(
  rows: T[],
  solid: (row: T) => boolean,
  days = 7,
): BarDatum[] {
  const out: BarDatum[] = [];
  const now = Date.now();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86_400_000);
    const key = dayKey(d);
    const inDay = rows.filter((r) => dayKey(r.createdAt) === key);
    out.push({
      label: d.toLocaleDateString("en-IN", { weekday: "short", timeZone: TZ }),
      full: d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: TZ }),
      solid: inDay.filter(solid).length,
      hatched: inDay.filter((r) => !solid(r)).length,
    });
  }
  return out;
}

/** The pending row whose response window closes first. */
export function soonest<T extends { status: string; expiresAt?: string }>(rows: T[]): T | null {
  const now = Date.now();
  return (
    rows
      .filter((r) => r.status === "sent" && r.expiresAt && new Date(r.expiresAt).getTime() > now)
      .sort((a, b) => new Date(a.expiresAt!).getTime() - new Date(b.expiresAt!).getTime())[0] ?? null
  );
}
