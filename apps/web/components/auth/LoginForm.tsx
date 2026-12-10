"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { AlertCircleIcon, ArrowRightIcon, LoaderCircleIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction, type AuthState } from "@/app/actions/auth";

const initial: AuthState = {};

/** Shared input look for the glass auth card. */
const FIELD =
  "h-11 rounded-xl border-[#CFDFF7] bg-white/80 px-3.5 text-base text-[#0A1838] shadow-[inset_0_1px_2px_rgba(1,42,166,0.06)] placeholder:text-[#33476E]/60 focus-visible:border-[#005BD6] focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/60 md:text-base";
const LABEL = "text-sm font-semibold text-[#0A1838]";
const LINK =
  "font-semibold text-[#004EB7] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005BD6]";

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, initial);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <div className="glass liquid-rim w-full max-w-md rounded-3xl p-6 sm:p-8">
      <form action={formAction} className="flex flex-col gap-5">
        <header className="flex flex-col gap-2">
          <h1 className="font-heading text-2xl font-bold leading-tight text-[#0A1838] sm:text-3xl">
            Welcome back
          </h1>
          <p className="text-sm leading-relaxed text-[#33476E]">
            Log in to your brand or creator account.
          </p>
        </header>

        {state.error && (
          <Alert variant="destructive" className="rounded-xl border-[#D92D20]/30 bg-white/90">
            <AlertCircleIcon />
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="email" className={LABEL}>
            Email
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@company.in"
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            className={FIELD}
          />
          <FieldError id="email-error" message={fieldErrors.email} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="password" className={LABEL}>
              Password
            </Label>
            <Link href="/forgot-password" className={`inline-flex min-h-11 items-center text-sm ${LINK}`}>
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={fieldErrors.password ? true : undefined}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
            className={FIELD}
          />
          <FieldError id="password-error" message={fieldErrors.password} />
        </div>

        <SubmitButton>Log in</SubmitButton>

        <p className="border-t border-[#CFDFF7]/80 pt-5 text-center text-sm text-[#33476E]">
          New here?{" "}
          <Link href="/signup" className={`inline-flex min-h-11 items-center ${LINK}`}>
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-destructive">
      <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      className="btn-liquid h-12 w-full rounded-xl border-0 text-base font-semibold focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/70"
      disabled={pending}
    >
      {pending ? (
        <>
          <LoaderCircleIcon className="motion-safe:animate-spin" data-icon="inline-start" aria-hidden />
          Signing in…
        </>
      ) : (
        <>
          {children}
          <ArrowRightIcon data-icon="inline-end" aria-hidden />
        </>
      )}
    </Button>
  );
}
