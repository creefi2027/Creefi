"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  AlertCircleIcon,
  CheckIcon,
  HandshakeIcon,
  MessagesSquareIcon,
  ShareIcon,
  ShieldOffIcon,
  XIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/creefi/StatusBadge";
import {
  acceptProposalAction,
  counterofferAction,
  declineProposalAction,
  revokeRevealAction,
  shareContactAction,
  type GateState,
} from "@/app/actions/gate";

const initial: GateState = {};

const FIELDS = [
  { value: "phone", label: "Phone number" },
  { value: "email", label: "Email address" },
  { value: "handle", label: "Exact @handle" },
];

/** Accept / counter / decline on a pending proposal. */
export function RespondActions({
  proposalId,
  allowCounter,
  autoShare,
  expiresAt,
}: {
  proposalId: string;
  allowCounter: boolean;
  autoShare: boolean;
  expiresAt?: string;
}) {
  const [acceptState, accept] = useActionState(acceptProposalAction, initial);
  const [declineState, decline] = useActionState(declineProposalAction, initial);
  const [counterState, counter] = useActionState(counterofferAction, initial);
  const [countering, setCountering] = useState(false);
  const [compensation, setCompensation] = useState<"cash" | "barter" | "hybrid">("cash");
  const state =
    acceptState.error || acceptState.ok
      ? acceptState
      : counterState.error || counterState.ok
        ? counterState
        : declineState;

  return (
    <div className="flex flex-col gap-3">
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

      <div className="flex flex-wrap gap-2">
        <form action={accept}>
          <input type="hidden" name="proposalId" value={proposalId} />
          <Pending label="Accept" pendingLabel="Accepting…" icon={<CheckIcon data-icon="inline-start" />} />
        </form>

        {allowCounter && (
          <Button variant="outline" size="lg" type="button" onClick={() => setCountering((v) => !v)}>
            <HandshakeIcon data-icon="inline-start" />
            {countering ? "Cancel counteroffer" : "Counteroffer"}
          </Button>
        )}

        <form action={decline}>
          <input type="hidden" name="proposalId" value={proposalId} />
          <Pending
            label="Decline"
            pendingLabel="Declining…"
            variant="outline"
            icon={<XIcon data-icon="inline-start" />}
          />
        </form>
      </div>

      {countering && (
        <form
          action={counter}
          className="grid gap-3 rounded-xl border border-border bg-muted/40 p-4 sm:grid-cols-2"
        >
          <input type="hidden" name="proposalId" value={proposalId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`comp-${proposalId}`}>Compensation</Label>
            <select
              id={`comp-${proposalId}`}
              name="compensationType"
              value={compensation}
              onChange={(e) => setCompensation(e.target.value as typeof compensation)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="cash">Cash</option>
              <option value="barter">Barter</option>
              <option value="hybrid">Cash + barter</option>
            </select>
          </div>
          {compensation !== "barter" && (
            <Field id={`cash-${proposalId}`} name="cashRupees" label="Your fee (₹, whole rupees)" inputMode="numeric" placeholder="15000" />
          )}
          {compensation !== "cash" && (
            <Field id={`barter-${proposalId}`} name="barterDescription" label="Barter value" placeholder="Dinner for two + ₹2,000 voucher" className="sm:col-span-2" />
          )}
          <Field id={`del-${proposalId}`} name="deliverables" label="Deliverables" placeholder="1 reel (45s) + 3 stories" className="sm:col-span-2" />
          <Field id={`days-${proposalId}`} name="deliveryDays" label="Delivery within (days)" type="number" min={1} max={365} placeholder="10" />
          <Field id={`valid-${proposalId}`} name="validDays" label="Offer valid for (days)" type="number" min={1} max={30} placeholder="7" />
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor={`msg-${proposalId}`}>Message</Label>
            <textarea
              id={`msg-${proposalId}`}
              name="message"
              rows={3}
              required
              minLength={20}
              placeholder="What you would change and why — e.g. move the shoot to a weekend."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Your counter goes to the brand. Chat opens only if they accept your terms. It is not a
            contract, and it does not share your contact details.
          </p>
          <div className="sm:col-span-2">
            <Pending label="Send counteroffer" pendingLabel="Sending…" />
          </div>
        </form>
      )}

      <p className="text-xs text-muted-foreground">
        {autoShare
          ? "Accepting opens a chat. It does not release your phone or email unless auto-share is on."
          : "Accepting opens a chat. Your phone and email stay private until you choose to share them."}
        {expiresAt && ` Reply by ${new Date(expiresAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} — after that the request lapses.`}
      </p>
    </div>
  );
}

function Field({
  id,
  name,
  label,
  className,
  ...rest
}: {
  id: string;
  name: string;
  label: string;
  className?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        name={name}
        required
        className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
        {...rest}
      />
    </div>
  );
}

/** Share / revoke on an accepted proposal. */
export function ShareActions({
  proposalId,
  threadType,
  contactShared,
  sharedFields,
  revealId,
}: {
  proposalId: string;
  threadType: "proposal" | "contact-request";
  contactShared: boolean;
  sharedFields: string[];
  revealId?: string;
}) {
  const [shareState, share] = useActionState(shareContactAction, initial);
  const [revokeState, revoke] = useActionState(revokeRevealAction, initial);
  const [open, setOpen] = useState(false);
  const state = shareState.error || shareState.ok ? shareState : revokeState;

  return (
    <div className="flex flex-col gap-3">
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
        <Button variant="outline" size="lg" asChild>
          <Link href={`/chat/${threadType}/${proposalId}`}>
            <MessagesSquareIcon data-icon="inline-start" />
            Open chat
          </Link>
        </Button>

        {contactShared ? (
          <>
            <StatusBadge tone="success">Shared: {sharedFields.join(", ")}</StatusBadge>
            {revealId && (
              <form action={revoke}>
                <input type="hidden" name="revealId" value={revealId} />
                <Pending
                  label="Revoke access"
                  pendingLabel="Revoking…"
                  variant="outline"
                  icon={<ShieldOffIcon data-icon="inline-start" />}
                />
              </form>
            )}
          </>
        ) : (
          <Button size="lg" onClick={() => setOpen((v) => !v)}>
            <ShareIcon data-icon="inline-start" />
            {open ? "Cancel" : "Share contact"}
          </Button>
        )}
      </div>

      {open && !contactShared && (
        <form
          action={share}
          className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-4"
        >
          <input type="hidden" name="proposalId" value={proposalId} />
          <input type="hidden" name="threadType" value={threadType} />

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Choose exactly what to share</legend>
            {FIELDS.map((field) => (
              <label key={field.value} className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  name="sharedFields"
                  value={field.value}
                  className="size-4 cursor-pointer accent-[#005BD6]"
                />
                <Label className="cursor-pointer text-sm font-normal">{field.label}</Label>
              </label>
            ))}
          </fieldset>

          <p className="text-xs text-muted-foreground">
            You can share one without the others, and take access back later.
          </p>

          <Pending label="Share selected" pendingLabel="Sharing…" />
        </form>
      )}
    </div>
  );
}

function Pending({
  label,
  pendingLabel,
  variant = "default",
  icon,
}: {
  label: string;
  pendingLabel: string;
  variant?: "default" | "outline";
  icon?: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" variant={variant} disabled={pending}>
      {icon}
      {pending ? pendingLabel : label}
    </Button>
  );
}
