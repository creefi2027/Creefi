"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircleIcon, SendIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { sendMessageAction, type GateState } from "@/app/actions/gate";

const initial: GateState = {};

export function ChatComposer({
  threadType,
  threadId,
}: {
  threadType: string;
  threadId: string;
}) {
  const [state, action] = useActionState(sendMessageAction, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2">
      <input type="hidden" name="threadType" value={threadType} />
      <input type="hidden" name="threadId" value={threadId} />

      {state.error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-end gap-2">
        <label htmlFor="chat-text" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-text"
          name="text"
          rows={2}
          maxLength={4000}
          required
          placeholder="Write a message…"
          className="min-h-11 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <SendButton />
      </div>
    </form>
  );
}

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      <SendIcon data-icon="inline-start" />
      {pending ? "Sending…" : "Send"}
    </Button>
  );
}
