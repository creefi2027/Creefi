"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircleIcon, CheckCircle2Icon, LockIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveContactDetailsAction, type ProfileState } from "@/app/actions/profile";

const initial: ProfileState = {};

/**
 * Private contact details. Never shown to a brand unless the creator shares a
 * specific field on a specific conversation (CLAUDE.md Section 2).
 */
export function ContactDetailsForm({ phone, email }: { phone: string; email: string }) {
  const [state, formAction] = useActionState(saveContactDetailsAction, initial);

  return (
    <Card className="fy-card max-w-3xl border-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-heading">
          <LockIcon className="size-4 text-primary" aria-hidden />
          Private contact details
        </CardTitle>
        <CardDescription>
          Hidden from every brand. You choose, per conversation, whether to share your phone, your
          email or both, and you can take access back at any time.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-5">
          {state.error && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          {state.ok && (
            <Alert>
              <CheckCircle2Icon />
              <AlertDescription>Contact details saved.</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="contact-phone">Phone (WhatsApp)</Label>
              <Input
                id="contact-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="98300 12345"
                defaultValue={phone}
              />
              <p className="text-xs text-muted-foreground">10-digit Indian mobile, or +country code.</p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="contact-email">Work email</Label>
              <Input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="collabs@yourname.in"
                defaultValue={email}
              />
              <p className="text-xs text-muted-foreground">Can differ from your sign-in email.</p>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Changing or clearing a value also changes what brands you already shared it with can see.
            Your exact @handle comes from your connected account.
          </p>

          <Save />
        </form>
      </CardContent>
    </Card>
  );
}

function Save() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-fit" disabled={pending}>
      {pending ? "Saving…" : "Save contact details"}
    </Button>
  );
}
