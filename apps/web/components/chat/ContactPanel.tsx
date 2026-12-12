"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { AlertCircleIcon, CheckIcon, LockIcon, ShareIcon, ShieldOffIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/creefi/StatusBadge";
import { revokeRevealAction, shareContactAction, type GateState } from "@/app/actions/gate";

type Field = "phone" | "email" | "handle";

const LABELS: Record<Field, string> = {
  phone: "Phone number",
  email: "Email address",
  handle: "Exact @handle",
};

const initial: GateState = {};

/**
 * Creator-side share panel for one conversation, for both thread types.
 *
 * Shares an explicit field list through the creator-only route for this thread
 * (CLAUDE.md Section 2). Only fields the creator has on file are offered, so a
 * share never claims to send something that does not exist.
 */
export function CreatorContactPanel({
  threadType,
  threadId,
  share,
  onFile,
}: {
  threadType: "proposal" | "contact-request";
  threadId: string;
  share: { revealId: string; sharedFields: Field[] } | null;
  onFile: Field[];
}) {
  const [shareState, shareAction] = useActionState(shareContactAction, initial);
  const [revokeState, revokeAction] = useActionState(revokeRevealAction, initial);
  const [open, setOpen] = useState(false);
  const state = shareState.error || shareState.ok ? shareState : revokeState;
  const unshared = onFile.filter((f) => !share?.sharedFields.includes(f));

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/30 p-4">
      {state.error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.message && (
        <Alert>
          <CheckIcon />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <LockIcon className="size-4 text-primary" aria-hidden />
        {share ? (
          <StatusBadge tone="success">
            Shared: {share.sharedFields.map((f) => LABELS[f].toLowerCase()).join(", ")}
          </StatusBadge>
        ) : (
          <span className="text-sm font-medium">Your contact details are private in this chat.</span>
        )}

        <div className="ml-auto flex flex-wrap gap-2">
          {unshared.length > 0 && (
            <Button size="sm" variant={share ? "outline" : "default"} onClick={() => setOpen((v) => !v)}>
              <ShareIcon data-icon="inline-start" />
              {open ? "Cancel" : share ? "Share more" : "Share contact"}
            </Button>
          )}
          {share && (
            <form action={revokeAction}>
              <input type="hidden" name="revealId" value={share.revealId} />
              <Submit label="Revoke access" pending="Revoking…" variant="outline" icon={<ShieldOffIcon data-icon="inline-start" />} />
            </form>
          )}
        </div>
      </div>

      {onFile.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Nothing to share yet.{" "}
          <Link href="/creator/profile" className="font-semibold text-primary underline-offset-4 hover:underline">
            Add your phone or email
          </Link>{" "}
          to your private details first.
        </p>
      )}

      {open && unshared.length > 0 && (
        <form action={shareAction} className="flex flex-col gap-3 border-t border-border pt-3">
          <input type="hidden" name="proposalId" value={threadId} />
          <input type="hidden" name="threadType" value={threadType} />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">Choose exactly what this brand gets</legend>
            {unshared.map((field) => (
              <label key={field} className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input type="checkbox" name="sharedFields" value={field} className="size-4 cursor-pointer accent-[#005BD6]" />
                {LABELS[field]}
              </label>
            ))}
          </fieldset>
          <Submit label="Share selected" pending="Sharing…" />
        </form>
      )}
    </div>
  );
}

function Submit({
  label,
  pending: pendingLabel,
  variant = "default",
  icon,
}: {
  label: string;
  pending: string;
  variant?: "default" | "outline";
  icon?: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant={variant} disabled={pending} className="w-fit">
      {icon}
      {pending ? pendingLabel : label}
    </Button>
  );
}
