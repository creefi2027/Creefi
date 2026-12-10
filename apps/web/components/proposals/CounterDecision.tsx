"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircleIcon, CheckIcon, XIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { counterDecisionAction, type WithdrawState } from "@/app/actions/proposals";

const initial: WithdrawState = {};

/**
 * The brand's answer to a counteroffer (ADR-0006). The credit has been locked
 * since the brief was sent: accepting uses it and opens chat, declining
 * returns it. Neither shares any contact.
 */
export function CounterDecision({ proposalId, validUntil }: { proposalId: string; validUntil?: string }) {
  const [state, action] = useActionState(counterDecisionAction, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="proposalId" value={proposalId} />
      {state.error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.message ? (
        <p role="status" className="text-sm font-medium text-foreground">
          {state.message}
        </p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Your credit stays locked until you answer.
            {validUntil &&
              ` This counter is valid until ${new Date(validUntil).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}; after that the credit comes back on its own.`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Choice decision="accept" />
            <Choice decision="decline" />
          </div>
        </>
      )}
    </form>
  );
}

function Choice({ decision }: { decision: "accept" | "decline" }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("decision") === decision;
  const accept = decision === "accept";
  return (
    <Button
      type="submit"
      name="decision"
      value={decision}
      size="lg"
      variant={accept ? "default" : "outline"}
      disabled={pending}
      className="w-fit"
    >
      {accept ? <CheckIcon data-icon="inline-start" /> : <XIcon data-icon="inline-start" />}
      {accept
        ? mine
          ? "Accepting…"
          : "Accept counter · uses 1 credit"
        : mine
          ? "Declining…"
          : "Decline · credit back"}
    </Button>
  );
}
