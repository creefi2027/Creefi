"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { AlertCircleIcon, CheckCircle2Icon, SendIcon, ShieldCheckIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { TierBadge } from "@/components/creefi/TierBadge";
import { sendProposalAction, type SendProposalState } from "@/app/actions/proposals";
import type { Tier } from "@/lib/creatorsData";
import { cn } from "@/lib/utils";

const MIN_BRIEF = 20;
const MAX_BRIEF = 2000;

const initial: SendProposalState = {};

interface ProposalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatorId: string;
  creatorName: string;
  creatorTier: Tier;
  /** Protected credits: reserve on send, used only once accepted (ADR-0006). */
  protectedCredits?: boolean;
  responseWindowHours?: number;
}

const newKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function ProposalModal({
  open,
  onOpenChange,
  creatorId,
  creatorName,
  creatorTier,
  protectedCredits = false,
  responseWindowHours = 72,
}: ProposalModalProps) {
  const [state, formAction] = useActionState(sendProposalAction, initial);
  const [brief, setBrief] = useState("");
  const [touched, setTouched] = useState(false);
  // One key per draft: every resubmit of this form reuses it, so a double
  // click or retry can never reserve twice. A new draft gets a new key.
  const [idempotencyKey, setIdempotencyKey] = useState(newKey);

  const tooShort = brief.trim().length < MIN_BRIEF;
  const invalid = touched && tooShort;

  // Clear the draft once a send lands so reopening does not resubmit it.
  // Adjusted during render (React's pattern for deriving from a new result),
  // once per action result, so no effect re-runs or cascading renders.
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.ok) {
      setBrief("");
      setTouched(false);
      setIdempotencyKey(newKey());
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {state.ok ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-heading">
                <CheckCircle2Icon className="size-5 text-emerald-600" aria-hidden />
                Request sent
              </DialogTitle>
              <DialogDescription>
                {creatorName} has it in their inbox.{" "}
                {state.chargePath === "reserve"
                  ? `One credit is reserved. It stays locked and is used only once the request is accepted within ${responseWindowHours} hours; otherwise it comes back to you.`
                  : state.chargePath === "free"
                    ? "This one is free — you are already connected."
                    : "You will hear back when they accept or decline."}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
              <span className="font-number font-semibold text-foreground">
                {state.creditsRemaining}
              </span>{" "}
              credits available
              {state.creditsReserved ? (
                <>
                  {" · "}
                  <span className="font-number font-semibold text-foreground">
                    {state.creditsReserved}
                  </span>{" "}
                  reserved
                </>
              ) : null}
              .
            </div>

            <DialogFooter>
              <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button size="lg" asChild>
                <Link href="/client/proposals">View proposals</Link>
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form action={formAction}>
            <input type="hidden" name="creatorId" value={creatorId} />
            <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

            <DialogHeader>
              <DialogTitle className="font-heading">Request a collaboration</DialogTitle>
              <DialogDescription>
                To {creatorName} ·{" "}
                {protectedCredits
                  ? "reserves 1 credit, used only if the request is accepted."
                  : "costs 1 credit, charged when you send."}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-4 py-4">
              {state.error && (
                <Alert variant="destructive">
                  <AlertCircleIcon />
                  <AlertDescription>{state.error}</AlertDescription>
                </Alert>
              )}

              <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2.5">
                <TierBadge tier={creatorTier} />
                <span className="text-sm text-muted-foreground">{creatorName}</span>
              </div>

              <div className="flex flex-col gap-2" data-invalid={invalid || undefined}>
                <Label htmlFor="briefText">Your brief</Label>
                <textarea
                  id="briefText"
                  name="briefText"
                  value={brief}
                  onChange={(event) => setBrief(event.target.value)}
                  onBlur={() => setTouched(true)}
                  maxLength={MAX_BRIEF}
                  rows={6}
                  aria-invalid={invalid || undefined}
                  aria-describedby="brief-help"
                  placeholder="What are you launching, what would you like them to make, and what's the budget or barter on offer?"
                  className={cn(
                    "w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors",
                    "placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                    invalid && "border-destructive focus-visible:ring-destructive/20",
                  )}
                />
                <p
                  id="brief-help"
                  className={cn("text-xs", invalid ? "text-destructive" : "text-muted-foreground")}
                >
                  {invalid
                    ? `Add a little more detail — at least ${MIN_BRIEF} characters so the creator can judge the fit.`
                    : `${brief.trim().length} / ${MAX_BRIEF} characters`}
                </p>
              </div>

              <p className="flex items-start gap-2 rounded-xl border border-border bg-secondary/60 px-3 py-2.5 text-xs leading-relaxed text-secondary-foreground">
                <ShieldCheckIcon className="mt-px size-4 shrink-0" aria-hidden />
                {protectedCredits
                  ? `If ${creatorName} declines, does not reply within ${responseWindowHours} hours, or you withdraw, the credit returns to your balance (as credit, not cash). Repeat requests to a creator you are already connected with are free.`
                  : `The credit is spent on send, whether or not ${creatorName} accepts.`}{" "}
                You get their contact details only if they choose to share them.
              </p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <SubmitButton disabled={tooShort} protectedCredits={protectedCredits} />
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SubmitButton({
  disabled,
  protectedCredits,
}: {
  disabled: boolean;
  protectedCredits: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={disabled || pending}>
      <SendIcon data-icon="inline-start" />
      {pending ? "Sending…" : protectedCredits ? "Send request · reserve 1" : "Send · 1 credit"}
    </Button>
  );
}
