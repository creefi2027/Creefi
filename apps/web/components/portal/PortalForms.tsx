"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  AlertCircleIcon,
  CheckIcon,
  FileUpIcon,
  KeyRoundIcon,
  MessagesSquareIcon,
  SendIcon,
  Trash2Icon,
  UnplugIcon,
  XIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  applyVerificationAction,
  changePasswordAction,
  declineCreatorRequestAction,
  deleteAccountAction,
  disconnectSocialAction,
  reachOutAction,
  removeKycAction,
  saveBrandProfileAction,
  uploadKycAction,
  type FormState,
} from "@/app/actions/portal";
import { withdrawContactRequestAction } from "@/app/actions/gate";

const initial: FormState = {};

function Feedback({ state }: { state: FormState }) {
  if (state.error) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon />
        <AlertDescription>{state.error}</AlertDescription>
      </Alert>
    );
  }
  if (state.message) {
    return (
      <p role="status" className="flex items-start gap-2 text-sm font-medium text-foreground">
        <CheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
        {state.message}
      </p>
    );
  }
  return null;
}

function Submit({
  label,
  pendingLabel,
  icon,
  variant = "default",
  size = "lg",
  disabled,
}: {
  label: string;
  pendingLabel: string;
  icon?: React.ReactNode;
  variant?: "default" | "outline" | "destructive";
  size?: "sm" | "lg";
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} size={size} disabled={pending || disabled} className="w-fit">
      {icon}
      {pending ? pendingLabel : label}
    </Button>
  );
}

function Field({
  id,
  label,
  hint,
  ...input
}: { id: string; label: string; hint?: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} {...input} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/* ------------------------------------------------------------ brand side ---- */

export function BrandSettingsForm(props: {
  companyName: string;
  city: string;
  industryCategory: string;
  gstNumber: string | null;
  openToCreatorOutreach: boolean;
}) {
  const [state, action] = useActionState(saveBrandProfileAction, initial);
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="companyName" label="Company name" defaultValue={props.companyName} required minLength={2} autoComplete="organization" />
        <Field id="city" label="City" defaultValue={props.city} required minLength={2} autoComplete="address-level2" />
        <Field id="industryCategory" label="Industry" defaultValue={props.industryCategory} required minLength={2} />
        <Field
          id="gstNumber"
          label="GSTIN (optional)"
          defaultValue={props.gstNumber ?? ""}
          maxLength={15}
          placeholder="19AABCU9603R1ZM"
          className="font-number uppercase"
          hint="Printed on your GST invoices. Leave empty if you are not registered."
        />
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4">
        <input
          type="checkbox"
          name="openToCreatorOutreach"
          defaultChecked={props.openToCreatorOutreach}
          className="mt-0.5 size-5 accent-[#005BD6]"
        />
        <span className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Let creators reach out to us</span>
          <span className="text-sm text-muted-foreground">
            Creators see your company name, city and industry, and can start a conversation. It costs you
            nothing and reveals nothing — their contact stays private until they choose to share it, and you
            can decline any request.
          </span>
        </span>
      </label>

      <Feedback state={state} />
      <Submit label="Save company details" pendingLabel="Saving…" />
    </form>
  );
}

export function DeclineRequestButton({ requestId }: { requestId: string }) {
  const [state, action] = useActionState(declineCreatorRequestAction, initial);
  if (state.ok) return <Feedback state={state} />;
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      <Feedback state={state} />
      <Submit label="Decline" pendingLabel="Declining…" variant="outline" icon={<XIcon data-icon="inline-start" />} />
    </form>
  );
}

/* ---------------------------------------------------------- creator side ---- */

export function ReachOutForm({ brandId, brandName }: { brandId: string; brandName: string }) {
  const [state, action] = useActionState(reachOutAction, initial);
  const [open, setOpen] = useState(false);
  if (state.ok) {
    return (
      <div className="flex flex-col gap-2">
        <Feedback state={state} />
        {state.fields?.threadId && (
          <Button asChild variant="outline" size="lg" className="w-fit">
            <Link href={`/chat/contact-request/${state.fields.threadId}`}>
              <MessagesSquareIcon data-icon="inline-start" />
              Open chat
            </Link>
          </Button>
        )}
      </div>
    );
  }
  if (!open) {
    return (
      <Button type="button" size="lg" className="w-fit" onClick={() => setOpen(true)}>
        <SendIcon data-icon="inline-start" />
        Reach out
      </Button>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`msg-${brandId}`}>Your note to {brandName}</Label>
        <textarea
          id={`msg-${brandId}`}
          name="messageText"
          rows={4}
          minLength={20}
          maxLength={2000}
          required
          placeholder="What you make, who watches it, and one idea for them."
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
        />
        <p className="text-xs text-muted-foreground">
          This opens a chat. It does not share your phone, email or handle — you decide that later.
        </p>
      </div>
      <Feedback state={state} />
      <div className="flex flex-wrap gap-2">
        <Submit label="Send" pendingLabel="Sending…" icon={<SendIcon data-icon="inline-start" />} />
        <Button type="button" variant="outline" size="lg" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function WithdrawRequestButton({ requestId }: { requestId: string }) {
  const [state, action] = useActionState(withdrawContactRequestAction, initial);
  if (state.ok) return <Feedback state={state} />;
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      <Feedback state={state} />
      <Submit label="Withdraw" pendingLabel="Withdrawing…" variant="outline" icon={<XIcon data-icon="inline-start" />} />
    </form>
  );
}

export function KycUploadForm() {
  const [state, action] = useActionState(uploadKycAction, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="kyc-file">Add a document</Label>
        <input
          id="kyc-file"
          name="file"
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          required
          className="block w-full text-sm file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-secondary file:px-4 file:text-sm file:font-semibold file:text-secondary-foreground"
        />
        <p className="text-xs text-muted-foreground">PDF, JPEG or PNG, up to 5 MB. PAN or Aadhaar (masked) is enough.</p>
      </div>
      <Feedback state={state} />
      <Submit label="Upload" pendingLabel="Uploading…" variant="outline" icon={<FileUpIcon data-icon="inline-start" />} />
    </form>
  );
}

export function KycRemoveButton({ docKey, name }: { docKey: string; name: string }) {
  const [state, action] = useActionState(removeKycAction, initial);
  return (
    <form action={action}>
      <input type="hidden" name="key" value={docKey} />
      {state.error && <span className="text-xs text-destructive">{state.error}</span>}
      <Button type="submit" variant="outline" size="sm" aria-label={`Remove ${name}`}>
        <Trash2Icon />
      </Button>
    </form>
  );
}

export function ApplyVerificationForm({ keys }: { keys: string[] }) {
  const [state, action] = useActionState(applyVerificationAction, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      {keys.map((k) => (
        <input key={k} type="hidden" name="kycDocs" value={k} />
      ))}
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" name="consent" required className="mt-0.5 size-4 accent-[#005BD6]" />
        <span className="text-muted-foreground">
          These documents are mine. Creefi may use them only to verify my identity, and deletes them if I
          delete my account.
        </span>
      </label>
      <Feedback state={state} />
      <Submit label="Apply for the badge" pendingLabel="Sending…" disabled={keys.length === 0} />
    </form>
  );
}

export function DisconnectButton({ platform }: { platform: string }) {
  const [state, action] = useActionState(disconnectSocialAction, initial);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="platform" value={platform} />
      <Feedback state={state} />
      {!state.ok && (
        <Submit label="Disconnect" pendingLabel="Disconnecting…" variant="outline" size="sm" icon={<UnplugIcon data-icon="inline-start" />} />
      )}
    </form>
  );
}

/* ---------------------------------------------------------------- account -- */

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePasswordAction, initial);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="currentPassword" label="Current password" type="password" autoComplete="current-password" required />
        <Field id="newPassword" label="New password" type="password" autoComplete="new-password" minLength={10} required hint="At least 10 characters." />
        <Field id="confirmPassword" label="Repeat new password" type="password" autoComplete="new-password" minLength={10} required />
      </div>
      <Feedback state={state} />
      <Submit label="Change password" pendingLabel="Saving…" variant="outline" icon={<KeyRoundIcon data-icon="inline-start" />} />
    </form>
  );
}

export function DeleteAccountForm({ role }: { role: "brand" | "creator" }) {
  const [state, action] = useActionState(deleteAccountAction, initial);
  const [armed, setArmed] = useState(false);
  if (!armed) {
    return (
      <Button type="button" variant="outline" size="lg" className="w-fit border-destructive/40 text-destructive" onClick={() => setArmed(true)}>
        <Trash2Icon data-icon="inline-start" />
        Delete my account…
      </Button>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
      <ul className="list-disc pl-5 text-sm text-muted-foreground">
        {role === "creator" ? (
          <>
            <li>Every open request is closed and the brand gets its locked credit back.</li>
            <li>Your phone, email, handles, payout details and KYC documents are erased.</li>
            <li>Every contact share is revoked; your messages are deleted.</li>
          </>
        ) : (
          <>
            <li>Every open request is withdrawn; unused credits are forfeited.</li>
            <li>Anything creators shared with you stops being visible; your messages are deleted.</li>
            <li>GST invoices are kept, as the law requires.</li>
          </>
        )}
        <li>You are signed out and cannot sign in again. This cannot be undone.</li>
      </ul>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="password" label="Your password" type="password" autoComplete="current-password" required />
        <Field id="confirm" label="Type DELETE to confirm" autoComplete="off" required pattern="DELETE" />
      </div>
      <Feedback state={state} />
      <div className="flex flex-wrap gap-2">
        <Submit label="Delete permanently" pendingLabel="Deleting…" variant="destructive" icon={<Trash2Icon data-icon="inline-start" />} />
        <Button type="button" variant="outline" size="lg" onClick={() => setArmed(false)}>
          Keep my account
        </Button>
      </div>
    </form>
  );
}
