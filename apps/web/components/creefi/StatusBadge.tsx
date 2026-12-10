import { cn } from "@/lib/utils";

/**
 * Status pill for proposals, reveals and verification states.
 *
 * Colour never carries the meaning on its own — the label always says what the
 * state is, so the pill stays readable for colour-blind users and in print.
 */
export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

const TONES: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground ring-1 ring-inset ring-border",
  info: "bg-[#EAF3FF] text-[#003C8E] ring-1 ring-inset ring-[#CCE1FE]",
  success: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
  warning: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  danger: "bg-red-50 text-red-800 ring-1 ring-inset ring-red-200",
};

export function StatusBadge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: StatusTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Proposal lifecycle — V1 statuses plus the protected-credit terminal states. */
export const PROPOSAL_TONES: Record<string, StatusTone> = {
  sent: "warning",
  countered: "info",
  accepted: "success",
  declined: "danger",
  expired: "neutral",
  withdrawn: "neutral",
  cancelled: "neutral",
  chatting: "info",
};

/** Human labels — the raw status is an API value, not copy. */
export const PROPOSAL_LABELS: Record<string, string> = {
  sent: "Awaiting reply",
  countered: "Counteroffer",
  accepted: "Connected",
  declined: "Declined",
  expired: "Expired",
  withdrawn: "Withdrawn",
  cancelled: "Cancelled",
};
