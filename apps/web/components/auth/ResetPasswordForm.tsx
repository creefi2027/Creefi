"use client";

import { useActionState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { AlertCircleIcon, CheckCircle2Icon, KeyRoundIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordAction, type ResetState } from "@/app/actions/auth";

const initial: ResetState = {};

/**
 * The fragment is read once and remembered, then wiped from the address bar.
 * Remembering it keeps the snapshot stable across renders after the wipe.
 */
let captured: string | null = null;
function readToken(): string {
  if (captured === null) {
    captured = window.location.hash.replace(/^#/, "");
    if (captured) window.history.replaceState(null, "", window.location.pathname);
  }
  return captured;
}
const noSubscribe = () => () => {};

const FIELD =
  "h-11 rounded-xl border-[#CFDFF7] bg-white/80 px-3.5 text-base text-[#0A1838] shadow-[inset_0_1px_2px_rgba(1,42,166,0.06)] focus-visible:border-[#005BD6] focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/60 md:text-base";
const LABEL = "text-sm font-semibold text-[#0A1838]";

/**
 * The token lives in the URL fragment, which browsers never send to a server.
 * It is read here, then the fragment is cleared from the address bar so it
 * does not linger in history or a screenshot.
 */
export function ResetPasswordForm() {
  const [state, formAction] = useActionState(resetPasswordAction, initial);
  // null during SSR; the fragment once hydrated.
  const token = useSyncExternalStore(noSubscribe, readToken, () => null);

  return (
    <div className="glass liquid-rim w-full max-w-md rounded-3xl p-6 sm:p-8">
      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-3">
          <span className="bg-brand-gradient grid size-12 place-items-center rounded-2xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_10px_24px_-12px_rgba(0,91,214,0.7)]">
            <KeyRoundIcon className="size-5" aria-hidden />
          </span>
          <h1 className="font-heading text-2xl font-bold leading-tight text-[#0A1838] sm:text-3xl">
            Choose a new password
          </h1>
          <p className="text-sm leading-relaxed text-[#33476E]">
            This link works once and expires 30 minutes after support created it. Setting a new
            password signs you out everywhere else.
          </p>
        </header>

        {state.ok ? (
          <>
            <Alert className="rounded-xl bg-white/90">
              <CheckCircle2Icon />
              <AlertDescription>Your password is reset. Log in with the new one.</AlertDescription>
            </Alert>
            <Button size="lg" asChild className="btn-liquid h-12 w-full rounded-xl border-0 text-base font-semibold">
              <Link href="/login">Go to log in</Link>
            </Button>
          </>
        ) : token === "" ? (
          <Alert variant="destructive" className="rounded-xl border-[#D92D20]/30 bg-white/90">
            <AlertCircleIcon />
            <AlertDescription>
              This page needs the full reset link from support.{" "}
              <Link href="/forgot-password" className="font-semibold underline-offset-4 hover:underline">
                Ask for a new one
              </Link>
              .
            </AlertDescription>
          </Alert>
        ) : (
          <form action={formAction} className="flex flex-col gap-5">
            <input type="hidden" name="token" value={token ?? ""} />

            {state.error && (
              <Alert variant="destructive" className="rounded-xl border-[#D92D20]/30 bg-white/90">
                <AlertCircleIcon />
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="password" className={LABEL}>
                New password
              </Label>
              <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={200} className={FIELD} />
              <p className="text-xs text-[#33476E]">At least 10 characters.</p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirm" className={LABEL}>
                Repeat it
              </Label>
              <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={10} maxLength={200} className={FIELD} />
            </div>

            <Submit disabled={token === null} />
          </form>
        )}
      </div>
    </div>
  );
}

function Submit({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending || disabled}
      className="btn-liquid h-12 w-full rounded-xl border-0 text-base font-semibold focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/70"
    >
      {pending ? "Saving…" : "Set new password"}
    </Button>
  );
}
