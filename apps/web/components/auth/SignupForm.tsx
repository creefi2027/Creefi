"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BuildingIcon,
  CircleCheckIcon,
  LoaderCircleIcon,
  SparklesIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signupAction, type AuthState } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

type Role = "creator" | "brand";

const initial: AuthState = {};

/** Shared input look for the glass auth card. */
const FIELD =
  "h-11 rounded-xl border-[#CFDFF7] bg-white/80 px-3.5 text-base text-[#0A1838] shadow-[inset_0_1px_2px_rgba(1,42,166,0.06)] placeholder:text-[#33476E]/60 focus-visible:border-[#005BD6] focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/60 md:text-base";
const LABEL = "text-sm font-semibold text-[#0A1838]";
const LINK =
  "font-semibold text-[#004EB7] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005BD6]";

const ROLE_OPTIONS = [
  { value: "creator", label: "Creator", hint: "List your profile free", icon: SparklesIcon },
  { value: "brand", label: "Brand", hint: "Find creators, send proposals", icon: BuildingIcon },
] as const;

export function SignupForm() {
  const [role, setRole] = useState<Role>("creator");
  const [state, formAction] = useActionState(signupAction, initial);
  const fieldErrors = state.fieldErrors ?? {};

  /** aria wiring for an input whose server-side error may be rendered below it. */
  const errorProps = (field: string, extraDescribedBy?: string) => {
    const describedBy = [fieldErrors[field] ? `${field}-error` : null, extraDescribedBy]
      .filter(Boolean)
      .join(" ");
    return {
      "aria-invalid": fieldErrors[field] ? true : undefined,
      "aria-describedby": describedBy || undefined,
    } as const;
  };

  return (
    <div className="glass liquid-rim w-full max-w-lg rounded-3xl p-6 sm:p-8">
      <form action={formAction} className="flex flex-col gap-5">
        <input type="hidden" name="role" value={role} />

        <header className="flex flex-col gap-2">
          <h1 className="font-heading text-2xl font-bold leading-tight text-[#0A1838] sm:text-3xl">
            Create your account
          </h1>
          <p className="text-sm leading-relaxed text-[#33476E]">
            Creators list free, forever. Brands only pay when they send a proposal.
          </p>
        </header>

        {state.error && (
          <Alert variant="destructive" className="rounded-xl border-[#D92D20]/30 bg-white/90">
            <AlertCircleIcon />
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold text-[#0A1838]">I am a…</legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLE_OPTIONS.map((option) => {
              const selected = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRole(option.value)}
                  aria-pressed={selected}
                  className={cn(
                    "glass glass-sheen relative flex min-h-24 cursor-pointer flex-col items-start gap-2 rounded-2xl p-3.5 text-left outline-none transition-[border-color,box-shadow,background] duration-200 focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/70 sm:p-4",
                    selected
                      ? "border-[#005BD6] bg-white shadow-[inset_0_1px_0_#fff,0_12px_30px_-14px_rgba(0,91,214,0.6)]"
                      : "border-[#CFDFF7] hover:border-[#99C4FF]",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 place-items-center rounded-xl transition-colors",
                      selected ? "bg-brand-gradient text-white" : "bg-[#EAF3FF] text-[#005BD6]",
                    )}
                  >
                    <option.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-heading text-base font-semibold text-[#0A1838]">
                    {option.label}
                  </span>
                  <span className="text-xs leading-snug text-[#33476E]">{option.hint}</span>
                  {/* Selection is shown by icon + border, never colour alone. */}
                  {selected && (
                    <CircleCheckIcon
                      className="absolute right-3 top-3 size-5 text-[#005BD6]"
                      aria-hidden
                    />
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        {role === "creator" ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="displayName" className={LABEL}>
              Display name
            </Label>
            <Input
              id="displayName"
              name="displayName"
              autoComplete="nickname"
              required
              placeholder="How brands will see you"
              className={FIELD}
              {...errorProps("displayName")}
            />
            <FieldError id="displayName-error" message={fieldErrors.displayName} />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="companyName" className={LABEL}>
                Company name
              </Label>
              <Input
                id="companyName"
                name="companyName"
                autoComplete="organization"
                required
                placeholder="Bhukkad Cafe"
                className={FIELD}
                {...errorProps("companyName")}
              />
              <FieldError id="companyName-error" message={fieldErrors.companyName} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="city" className={LABEL}>
                  City
                </Label>
                <Input
                  id="city"
                  name="city"
                  autoComplete="address-level2"
                  required
                  placeholder="Kolkata"
                  className={FIELD}
                  {...errorProps("city")}
                />
                <FieldError id="city-error" message={fieldErrors.city} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="industryCategory" className={LABEL}>
                  Industry
                </Label>
                <Input
                  id="industryCategory"
                  name="industryCategory"
                  required
                  placeholder="Food & beverage"
                  className={FIELD}
                  {...errorProps("industryCategory")}
                />
                <FieldError id="industryCategory-error" message={fieldErrors.industryCategory} />
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="signup-email" className={LABEL}>
            Email
          </Label>
          <Input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@company.in"
            className={FIELD}
            {...errorProps("email")}
          />
          <FieldError id="email-error" message={fieldErrors.email} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="signup-password" className={LABEL}>
            Password
          </Label>
          <Input
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            className={FIELD}
            {...errorProps("password", "signup-password-hint")}
          />
          <p id="signup-password-hint" className="text-xs text-[#33476E]">
            At least 10 characters.
          </p>
          <FieldError id="password-error" message={fieldErrors.password} />
        </div>

        {/*
         * DPDP Act 2023 (CLAUDE.md Section 11): consent is stored as a
         * record at signup, purpose-limited to matchmaking. The API rejects
         * a signup without it, so this cannot be bypassed client-side.
         */}
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#CFDFF7] bg-white/70 p-4 transition-colors hover:border-[#99C4FF] has-[:focus-visible]:border-[#005BD6] has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-[#01CFF0]/60">
          <input
            type="checkbox"
            name="consent"
            required
            className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[#005BD6] outline-none"
          />
          <span className="text-[13px] leading-relaxed text-[#33476E]">
            I agree that Creefi may process my details for the purpose of matching brands and
            creators, and for nothing else. I can withdraw this consent and have my data
            erased at any time.
          </span>
        </label>

        <SubmitButton role={role} />

        <p className="border-t border-[#CFDFF7]/80 pt-5 text-center text-sm text-[#33476E]">
          Already have an account?{" "}
          <Link href="/login" className={`inline-flex min-h-11 items-center ${LINK}`}>
            Log in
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

function SubmitButton({ role }: { role: Role }) {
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
          Creating account…
        </>
      ) : (
        <>
          {`Create ${role} account`}
          <ArrowRightIcon data-icon="inline-end" aria-hidden />
        </>
      )}
    </Button>
  );
}
