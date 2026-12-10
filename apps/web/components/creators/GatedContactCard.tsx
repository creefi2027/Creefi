"use client";

import { useId } from "react";
import {
  AtSignIcon,
  LockKeyholeIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  SendIcon,
  ShieldCheckIcon,
  UnlockIcon,
} from "lucide-react";
import type { PublicCreator } from "@/lib/apiTypes";
import { cn } from "@/lib/utils";

interface GatedContactCardProps {
  creatorName: string;
  /**
   * Null unless the creator granted a ContactReveal to the viewing brand.
   * There is no `isGranted` boolean: a single nullable object means the locked
   * state cannot be rendered with contact data sitting beside it in props.
   */
  contact: PublicCreator["contact"];
  onSendProposal?: () => void;
}

export function GatedContactCard({ creatorName, contact, onSendProposal }: GatedContactCardProps) {
  const granted = contact !== null;

  return (
    <div className="glass flex flex-col gap-5 overflow-hidden rounded-3xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden
            className={cn(
              "relative grid size-11 shrink-0 place-items-center rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_20px_-10px_rgba(1,42,166,0.7)]",
              granted ? "bg-[#EAFCFF] text-[#005766] ring-1 ring-[#99F0FF]" : "bg-brand-gradient text-white",
            )}
          >
            {granted ? <UnlockIcon className="size-5" /> : <LockKeyholeIcon className="size-5" />}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-heading text-base font-bold text-[#0A1838]">Contact details</p>
            <p className="text-sm leading-snug text-[#33476E]">
              {granted
                ? `${creatorName} chose to share these with you.`
                : "Held back until the creator decides to share."}
            </p>
          </div>
        </div>

        {/* Status carries an icon and a word, never colour alone. */}
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold",
            granted
              ? "border-[#99F0FF] bg-[#EAFCFF] text-[#005766]"
              : "border-[#CCE1FE] bg-white/80 text-[#003C8E]",
          )}
        >
          {granted ? (
            <UnlockIcon className="size-3.5" aria-hidden />
          ) : (
            <LockIcon className="size-3.5" aria-hidden />
          )}
          {granted ? "Shared" : "Private"}
        </span>
      </div>

      {granted ? (
        <ul className="flex flex-col gap-2">
          {contact.phone && (
            <ContactRow icon={<PhoneIcon className="size-4" />} label="Phone">
              <span className="font-number">{contact.phone}</span>
            </ContactRow>
          )}
          {contact.email && (
            <ContactRow icon={<MailIcon className="size-4" />} label="Email">
              {contact.email}
            </ContactRow>
          )}
          {contact.handle && (
            <ContactRow icon={<AtSignIcon className="size-4" />} label="Handle">
              {contact.handle}
            </ContactRow>
          )}
        </ul>
      ) : (
        /*
         * The locked state renders no placeholder values at all — not even
         * blurred fake ones. A blur is a visual effect, and the data behind it
         * still ships to the browser. Nothing to reveal means nothing to leak.
         */
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[#99C4FF] bg-white/55 px-5 py-6 text-center">
          <LockedChannel />
          <div className="flex flex-col gap-1.5">
            <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-[#0A1838]">
              <ShieldCheckIcon className="size-4 shrink-0 text-[#005BD6]" aria-hidden />
              Creefi never releases contact details on its own
            </p>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-[#33476E]">
              Send {creatorName} a proposal. If they accept, they decide what to share and when —
              phone, email, or neither.
            </p>
          </div>
          {onSendProposal && (
            <button
              type="button"
              onClick={onSendProposal}
              className="btn-liquid inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0] focus-visible:ring-offset-2"
            >
              <SendIcon className="size-4" aria-hidden />
              Send proposal · 1 credit
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Decorative: brand node and creator node joined by the connector channel,
 * with a lock sitting on the channel. Purely illustrative, carries no data.
 */
function LockedChannel() {
  const gradientId = `gcc-${useId().replace(/:/g, "")}`;
  return (
    <div aria-hidden className="relative h-14 w-full max-w-[220px]">
      <svg viewBox="0 0 220 56" className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#005BD6" />
            <stop offset="100%" stopColor="#01CFF0" />
          </linearGradient>
        </defs>
        <path
          d="M24,28 C70,6 150,50 196,28"
          fill="none"
          stroke="#CCE1FE"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M24,28 C70,6 150,50 196,28"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
          strokeLinecap="round"
          className="anim-dash"
        />
        <circle cx="24" cy="28" r="11" fill="#012AA6" />
        <circle cx="24" cy="28" r="11" fill="none" stroke="#5BA1FF" className="anim-pulse-ring" />
        <circle cx="196" cy="28" r="11" fill="#01CFF0" />
        <circle
          cx="196"
          cy="28"
          r="11"
          fill="none"
          stroke="#5BE8FF"
          className="anim-pulse-ring"
          style={{ animationDelay: "1.6s" }}
        />
      </svg>
      <span className="glass-plate absolute left-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[#012AA6]">
        <LockKeyholeIcon className="size-5" />
      </span>
    </div>
  );
}

function ContactRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-white/90 bg-white/70 px-3 py-2.5 shadow-[inset_0_1px_0_#fff]">
      <span className="flex items-center gap-2 text-sm text-[#33476E]">
        <span className="text-[#005BD6]" aria-hidden>
          {icon}
        </span>
        {label}
      </span>
      <span className="min-w-0 break-all text-sm font-medium text-[#0A1838]">{children}</span>
    </li>
  );
}
