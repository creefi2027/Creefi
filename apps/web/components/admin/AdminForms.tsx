"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircleIcon, CheckIcon, XIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  decideVerificationAction,
  resolveDisputeAction,
  updateBoostConfigAction,
  updatePricingAction,
  type AdminState,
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

export function PricingForm({
  creditPacks,
  escrowFeePaise,
  gstRatePercent,
}: {
  creditPacks: Array<{ id: string; name: string; credits: number; pricePaise: number }>;
  escrowFeePaise: number;
  gstRatePercent: number;
}) {
  const [state, action] = useActionState(updatePricingAction, initial);

  return (
    <form action={action} className="flex flex-col gap-5">
      <Feedback state={state} />

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Credit packs</h3>
        {creditPacks.map((pack) => (
          <div key={pack.id} className="grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor={`pack_${pack.id}_name`} className="text-xs">
                Name
              </Label>
              <Input
                id={`pack_${pack.id}_name`}
                name={`pack_${pack.id}_name`}
                defaultValue={pack.name}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`pack_${pack.id}_credits`} className="text-xs">
                Credits
              </Label>
              <Input
                id={`pack_${pack.id}_credits`}
                name={`pack_${pack.id}_credits`}
                type="number"
                min={1}
                defaultValue={pack.credits}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`pack_${pack.id}_rupees`} className="text-xs">
                Price (₹, excl. GST)
              </Label>
              <Input
                id={`pack_${pack.id}_rupees`}
                name={`pack_${pack.id}_rupees`}
                type="number"
                step="0.01"
                min={0}
                defaultValue={(pack.pricePaise / 100).toFixed(2)}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="escrowFeeRupees" className="text-xs">
            Escrow fee (₹, flat — never a percentage)
          </Label>
          <Input
            id="escrowFeeRupees"
            name="escrowFeeRupees"
            type="number"
            step="0.01"
            min={0}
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
        Rupees here become integer paise before they reach the API. Both the storefront and the next
        checkout use the saved values, and the previous prices are kept in the audit log.
      </p>

      <Submit label="Save pricing" />
    </form>
  );
}
