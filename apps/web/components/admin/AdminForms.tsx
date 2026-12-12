"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircleIcon, CheckIcon, CopyIcon, KeyRoundIcon, XIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  decideVerificationAction,
  resolveDisputeAction,
  issueResetLinkAction,
  setSuspendedAction,
  updateBoostConfigAction,
  updatePricingAction,
  updateRateLimitsAction,
  type AdminState,
  type ResetLinkState,
} from "@/app/actions/admin";

const initial: AdminState = {};

function Feedback({ state }: { state: AdminState }) {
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
      <Alert>
        <CheckIcon />
        <AlertDescription>{state.message}</AlertDescription>
      </Alert>
    );
  }
  return null;
}

function Submit({
  label,
  variant = "default",
  size = "lg",
  icon,
}: {
  label: string;
  variant?: "default" | "outline";
  size?: "sm" | "lg";
  icon?: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size={size} variant={variant} disabled={pending}>
      {icon}
      {pending ? "Saving…" : label}
    </Button>
  );
}

/* ---------------------------------------------------------- verification ---- */

export function VerificationDecision({ requestId }: { requestId: string }) {
  const [state, action] = useActionState(decideVerificationAction, initial);

  return (
    <div className="flex flex-col gap-3">
      <Feedback state={state} />

      <form action={action} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="requestId" value={requestId} />

        <div className="flex flex-col gap-1">
          <Label htmlFor={`score-${requestId}`} className="text-xs">
            Audit score
          </Label>
          <Input
            id={`score-${requestId}`}
            name="engagementAuditScore"
            type="number"
            min={0}
            max={100}
            placeholder="0–100"
            className="w-28"
          />
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <Label htmlFor={`note-${requestId}`} className="text-xs">
            Note (recorded in the audit log)
          </Label>
          <Input id={`note-${requestId}`} name="note" placeholder="What did you check?" />
        </div>

        <Button type="submit" name="decision" value="approve" size="sm">
          <CheckIcon data-icon="inline-start" />
          Approve
        </Button>
        <Button type="submit" name="decision" value="reject" size="sm" variant="outline">
          <XIcon data-icon="inline-start" />
          Reject
        </Button>
      </form>
    </div>
  );
}

/* --------------------------------------------------------------- disputes ---- */

export function DisputeResolution({ dealId }: { dealId: string }) {
  const [state, action] = useActionState(resolveDisputeAction, initial);

  return (
    <div className="flex flex-col gap-3">
      <Feedback state={state} />

      <form action={action} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="dealId" value={dealId} />

        <div className="flex flex-1 flex-col gap-1">
          <Label htmlFor={`dnote-${dealId}`} className="text-xs">
            Reasoning (required, logged)
          </Label>
          <Input
            id={`dnote-${dealId}`}
            name="note"
            required
            minLength={5}
            placeholder="What the transcript and deliverables showed"
          />
        </div>

        <Button type="submit" name="outcome" value="release" size="sm">
          Release to creator
        </Button>
        <Button type="submit" name="outcome" value="refund" size="sm" variant="outline">
          Return to brand
        </Button>
      </form>
    </div>
  );
}

/* ----------------------------------------------------------- boost config ---- */

const TIERS = ["nano", "micro", "mid", "macro", "mega"] as const;

export function BoostConfigForm({
  tierWeights,
  engagementWeight,
  responseWeight,
  dealRateWeight,
}: {
  tierWeights: Record<string, number>;
  engagementWeight: number;
  responseWeight: number;
  dealRateWeight: number;
}) {
  const [state, action] = useActionState(updateBoostConfigAction, initial);

  return (
    <form action={action} className="flex flex-col gap-5">
      <Feedback state={state} />

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Tier weights</h3>
        <div className="grid gap-3 sm:grid-cols-5">
          {TIERS.map((tier) => (
            <div key={tier} className="flex flex-col gap-1">
              <Label htmlFor={`tier_${tier}`} className="text-xs capitalize">
                {tier}
              </Label>
              <Input
                id={`tier_${tier}`}
                name={`tier_${tier}`}
                type="number"
                step="0.05"
                min={0}
                max={10}
                defaultValue={tierWeights[tier]}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Quality weights</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { name: "engagementWeight", label: "Engagement", value: engagementWeight },
            { name: "responseWeight", label: "Response time", value: responseWeight },
            { name: "dealRateWeight", label: "Deal completion", value: dealRateWeight },
          ].map((field) => (
            <div key={field.name} className="flex flex-col gap-1">
              <Label htmlFor={field.name} className="text-xs">
                {field.label}
              </Label>
              <Input
                id={field.name}
                name={field.name}
                type="number"
                step="0.05"
                min={0}
                max={10}
                defaultValue={field.value}
              />
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Search reads these live. Saving reorders the public directory immediately, for everyone.
      </p>

      <Submit label="Save weights" />
    </form>
  );
}

/* ---------------------------------------------------------------- pricing ---- */

type PackRow = { key: string; id: string; name: string; credits: number; pricePaise: number; popular?: boolean };
type PlanRow = { plan: string; monthlyCredits: number; monthlyPricePaise: number };

const PLAN_NAMES: Record<string, string> = { starter: "Starter", growth: "Growth", scale: "Scale" };

/**
 * The owner's live price editor (founder decision Q6). Packs can be added,
 * edited and retired; one may be highlighted on the storefront. Saving
 * replaces the catalogue, is audited with the previous prices, and the public
 * pricing page and the next checkout read it straight away.
 */
export function PricingForm({
  creditPacks,
  plans,
  escrowFeePaise,
  gstRatePercent,
}: {
  creditPacks: Array<{ id: string; name: string; credits: number; pricePaise: number; popular?: boolean }>;
  plans: PlanRow[];
  escrowFeePaise: number;
  gstRatePercent: number;
}) {
  const [state, action] = useActionState(updatePricingAction, initial);
  const [rows, setRows] = useState<PackRow[]>(() =>
    creditPacks.map((p) => ({ ...p, key: p.id })),
  );
  const [popular, setPopular] = useState(() => creditPacks.find((p) => p.popular)?.id ?? "");
  const [nextKey, setNextKey] = useState(1);

  const addRow = () => {
    setRows((r) => [...r, { key: `new-${nextKey}`, id: "", name: "", credits: 10, pricePaise: 0 }]);
    setNextKey((k) => k + 1);
  };
  const removeRow = (key: string) => setRows((r) => r.filter((row) => row.key !== key));
  const setId = (key: string, id: string) =>
    setRows((r) => r.map((row) => (row.key === key ? { ...row, id } : row)));

  return (
    <form action={action} className="flex flex-col gap-6">
      <Feedback state={state} />
      <input type="hidden" name="packCount" value={rows.length} />
      <input type="hidden" name="popularPack" value={popular} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">Credit packs</legend>
        {rows.map((row, i) => (
          <div
            key={row.key}
            className="grid items-end gap-3 rounded-xl border border-border/70 p-3 sm:grid-cols-[1fr_1.2fr_0.7fr_1fr_auto]"
          >
            <div className="flex flex-col gap-1">
              <Label htmlFor={`pack_${i}_id`} className="text-xs">
                Id
              </Label>
              <Input
                id={`pack_${i}_id`}
                name={`pack_${i}_id`}
                defaultValue={row.id}
                placeholder="e.g. festive-30"
                pattern="[a-z0-9][a-z0-9\-]{0,39}"
                title="Lowercase letters, digits and dashes"
                onChange={(e) => setId(row.key, e.target.value.trim().toLowerCase())}
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`pack_${i}_name`} className="text-xs">
                Name
              </Label>
              <Input id={`pack_${i}_name`} name={`pack_${i}_name`} defaultValue={row.name} required />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`pack_${i}_credits`} className="text-xs">
                Credits
              </Label>
              <Input
                id={`pack_${i}_credits`}
                name={`pack_${i}_credits`}
                type="number"
                min={1}
                step={1}
                defaultValue={row.credits}
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`pack_${i}_rupees`} className="text-xs">
                Price (₹, excl. GST)
              </Label>
              <Input
                id={`pack_${i}_rupees`}
                name={`pack_${i}_rupees`}
                inputMode="decimal"
                defaultValue={row.pricePaise ? (row.pricePaise / 100).toFixed(2) : ""}
                required
              />
            </div>
            <div className="flex items-center gap-2 pb-1">
              <label className="flex min-h-9 cursor-pointer items-center gap-1.5 text-xs">
                <input
                  type="radio"
                  name="popularChoice"
                  checked={!!row.id && popular === row.id}
                  disabled={!row.id}
                  onChange={() => setPopular(row.id)}
                  className="size-4 accent-[var(--color-primary,#005BD6)]"
                />
                Highlight
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => removeRow(row.key)}
                disabled={rows.length <= 1}
                aria-label={`Remove pack ${row.name || i + 1}`}
              >
                <XIcon />
              </Button>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" size="sm" onClick={addRow} disabled={rows.length >= 10}>
            Add a pack
          </Button>
          {popular && (
            <Button type="button" variant="outline" size="sm" onClick={() => setPopular("")}>
              Clear highlight
            </Button>
          )}
          <p className="text-xs text-muted-foreground">
            Removing a row retires that pack from sale on save. Credits already bought are unaffected.
          </p>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">Monthly plans</legend>
        {plans.map((plan) => (
          <div key={plan.plan} className="grid items-end gap-3 sm:grid-cols-[0.8fr_1fr_1fr]">
            <p className="pb-2 text-sm font-medium">{PLAN_NAMES[plan.plan] ?? plan.plan}</p>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`plan_${plan.plan}_credits`} className="text-xs">
                Credits per month
              </Label>
              <Input
                id={`plan_${plan.plan}_credits`}
                name={`plan_${plan.plan}_credits`}
                type="number"
                min={0}
                step={1}
                defaultValue={plan.monthlyCredits}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`plan_${plan.plan}_rupees`} className="text-xs">
                Price per month (₹, excl. GST)
              </Label>
              <Input
                id={`plan_${plan.plan}_rupees`}
                name={`plan_${plan.plan}_rupees`}
                inputMode="decimal"
                defaultValue={(plan.monthlyPricePaise / 100).toFixed(2)}
              />
            </div>
          </div>
        ))}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="escrowFeeRupees" className="text-xs">
            Escrow fee (₹, flat — never a percentage)
          </Label>
          <Input
            id="escrowFeeRupees"
            name="escrowFeeRupees"
            inputMode="decimal"
            defaultValue={(escrowFeePaise / 100).toFixed(2)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="gstRatePercent" className="text-xs">
            GST rate (%)
          </Label>
          <Input
            id="gstRatePercent"
            name="gstRatePercent"
            type="number"
            step="0.1"
            min={0}
            max={100}
            defaultValue={gstRatePercent}
          />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Rupees here become integer paise before they reach the API. The public pricing page, the
        brand storefront and the next checkout all use the saved values at once; the previous prices
        are kept in the audit log.
      </p>

      <Submit label="Save pricing" />
    </form>
  );
}

/* ----------------------------------------------------------- rate limits ---- */

export function RateLimitForm({
  proposalMaxPerWindow,
  proposalWindowMinutes,
}: {
  proposalMaxPerWindow: number;
  proposalWindowMinutes: number;
}) {
  const [state, action] = useActionState(updateRateLimitsAction, initial);

  return (
    <form action={action} className="flex flex-col gap-5">
      <Feedback state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="proposalMaxPerWindow" className="text-xs">
            Proposals per brand
          </Label>
          <Input
            id="proposalMaxPerWindow"
            name="proposalMaxPerWindow"
            type="number"
            min={1}
            max={1000}
            step={1}
            required
            defaultValue={proposalMaxPerWindow}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="proposalWindowMinutes" className="text-xs">
            Every (minutes)
          </Label>
          <Input
            id="proposalWindowMinutes"
            name="proposalWindowMinutes"
            type="number"
            min={1}
            max={10080}
            step={1}
            required
            defaultValue={proposalWindowMinutes}
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        A brand over the limit is refused before any credit moves, so a blocked send costs nothing.
        Counted on the brand&apos;s own proposals in a rolling window.
      </p>
      <div>
        <Submit label="Save limit" />
      </div>
    </form>
  );
}

/* -------------------------------------------------------------- accounts ---- */

const initialReset: ResetLinkState = {};

/** Creates a single-use reset link and shows it once, with a copy button. */
export function ResetLinkButton({ userId }: { userId: string }) {
  const [state, action] = useActionState(issueResetLinkAction, initialReset);
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <form action={action}>
        <input type="hidden" name="userId" value={userId} />
        <Submit label="Reset link" variant="outline" size="sm" icon={<KeyRoundIcon data-icon="inline-start" />} />
      </form>
      {state.error && <p className="text-xs text-destructive">{state.error}</p>}
      {state.link && (
        <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/40 p-3">
          <code className="break-all text-xs">{state.link}</code>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(state.link!).then(() => setCopied(true));
              }}
            >
              <CopyIcon data-icon="inline-start" />
              {copied ? "Copied" : "Copy"}
            </Button>
            <span className="text-xs text-muted-foreground">
              Works once, until{" "}
              {new Date(state.expiresAt!).toLocaleTimeString("en-IN", { timeStyle: "short" })}.
              Send it only to the address on the account.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function SuspendForm({ userId, suspended }: { userId: string; suspended: boolean }) {
  const [state, action] = useActionState(setSuspendedAction, initial);
  const [open, setOpen] = useState(false);

  if (state.ok) return <p className="text-xs text-muted-foreground">{state.message}</p>;

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
        {open ? "Cancel" : suspended ? "Reactivate" : "Suspend"}
      </Button>
      {open && (
        <form action={action} className="flex flex-col gap-2">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="suspend" value={suspended ? "false" : "true"} />
          <Label htmlFor={`reason-${userId}`} className="text-xs">
            Reason (goes in the audit log)
          </Label>
          <Input id={`reason-${userId}`} name="reason" required minLength={5} maxLength={500} />
          {state.error && <p className="text-xs text-destructive">{state.error}</p>}
          <Submit label={suspended ? "Confirm reactivation" : "Confirm suspension"} size="sm" />
        </form>
      )}
    </div>
  );
}
