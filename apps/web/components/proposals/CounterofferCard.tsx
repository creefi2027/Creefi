import { HandshakeIcon } from "lucide-react";

export interface CounterofferView {
  compensationType: "cash" | "barter" | "hybrid";
  cashPaise?: number;
  barterDescription?: string;
  deliverables: string;
  deliveryDays: number;
  message: string;
  validUntil: string;
  decision?: "accepted" | "declined";
  decidedAt?: string;
}

const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

/** The creator's structured counter terms. Read-only; not a contract. */
export function CounterofferCard({ offer }: { offer: CounterofferView }) {
  const compensation =
    offer.compensationType === "barter"
      ? "Barter"
      : offer.compensationType === "hybrid"
        ? "Cash + barter"
        : "Cash";
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[#99C4FF] bg-[#EAF3FF] p-4 text-sm text-[#002B66]">
      <p className="flex items-center gap-2 font-heading font-bold">
        <HandshakeIcon className="size-4" aria-hidden /> Counteroffer
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-[#003C8E]">Compensation</dt>
        <dd>
          {compensation}
          {offer.cashPaise !== undefined && (
            <span className="font-number font-semibold"> · {rupees(offer.cashPaise)}</span>
          )}
        </dd>
        {offer.barterDescription && (
          <>
            <dt className="text-[#003C8E]">Barter</dt>
            <dd>{offer.barterDescription}</dd>
          </>
        )}
        <dt className="text-[#003C8E]">Deliverables</dt>
        <dd>{offer.deliverables}</dd>
        <dt className="text-[#003C8E]">Delivery</dt>
        <dd className="font-number">within {offer.deliveryDays} days</dd>
        <dt className="text-[#003C8E]">Valid until</dt>
        <dd>{new Date(offer.validUntil).toLocaleDateString("en-IN", { dateStyle: "medium" })}</dd>
      </dl>
      <p className="italic">&ldquo;{offer.message}&rdquo;</p>
      <p className="text-xs text-[#003C8E]">Not a contract — agree the final terms in chat.</p>
    </div>
  );
}
