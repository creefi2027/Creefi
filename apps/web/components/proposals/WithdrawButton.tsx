"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircleIcon, Undo2Icon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { withdrawProposalAction, type WithdrawState } from "@/app/actions/proposals";

const initial: WithdrawState = {};

/** Withdraw a pending request — the reserved credit returns. */
export function WithdrawButton({ proposalId }: { proposalId: string }) {
  const [state, action] = useActionState(withdrawProposalAction, initial);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="proposalId" value={proposalId} />
      {state.error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.message && <p className="text-xs text-muted-foreground">{state.message}</p>}
      <Submit />
    </form>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="lg" disabled={pending} className="w-fit">
      <Undo2Icon data-icon="inline-start" />
      {pending ? "Withdrawing…" : "Withdraw · get credit back"}
    </Button>
  );
}
