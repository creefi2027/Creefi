import { CheckIcon, CoinsIcon, FileTextIcon, ReceiptTextIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getFeatures } from "@/lib/features";
import { PortalShell } from "@/components/layout/PortalShell";
import { StatusBadge } from "@/components/creefi/StatusBadge";
import { BuyCreditsButton } from "@/components/payments/BuyCreditsButton";
import { ApiError, apiGet } from "@/lib/apiServer";

type MovementType = "purchase" | "grant" | "spend" | "refund" | "reserve" | "consume" | "release";

interface CreditBalance {
  balance: number;
  reserved?: number;
  transactions: Array<{
    type: MovementType;
    amount: number;
    ref?: string;
    createdAt: string;
  }>;
}

interface Pricing {
  packs: Array<{
    id: string;
    name: string;
    credits: number;
    pricePaise: number;
    totalPaise: number;
    perks?: string[];
    popular?: boolean;
  }>;
  gstRate: number;
}

interface InvoiceList {
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    subtotalPaise: number;
    gstPaise: number;
    totalPaise: number;
    issuedAt: string;
  }>;
}

const TONE = {
  purchase: "success",
  grant: "success",
  spend: "neutral",
  refund: "info",
  reserve: "warning",
  consume: "neutral",
  release: "info",
} as const;

/** Plain-language movement names. "Returned" is credit back, never cash. */
const MOVEMENT_LABEL: Record<MovementType, string> = {
  purchase: "Purchased",
  grant: "Granted",
  spend: "Spent on send",
  refund: "Refunded",
  reserve: "Reserved for a request",
  consume: "Used — creator connected",
  release: "Returned to balance",
};

/** Effect on the available balance. consume moves reserved → used, so 0. */
function availableDelta(type: MovementType, amount: number): string {
  if (type === "spend" || type === "reserve") return `-${amount}`;
  if (type === "consume") return "±0";
  return `+${amount}`;
}

/** Amounts arrive as integer paise and are only ever divided for display. */
const rupees = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default async function CreditsPage() {
  const [wallet, pricing, invoiceList, flags] = await Promise.all([
    apiGet<CreditBalance>("/credits/balance").catch((err) => {
      if (err instanceof ApiError) return null;
      throw err;
    }),
    apiGet<Pricing>("/pricing").catch(() => null),
    apiGet<InvoiceList>("/invoices").catch(() => null),
    getFeatures(),
  ]);

  return (
    <PortalShell
      title="Credits"
      eyebrow="Brand portal"
      description={
        flags.protectedCredits
          ? `One credit sends one proposal. It is reserved on send and only used when the request is accepted (by the creator, or by you accepting their counter) within ${flags.responseWindowHours} hours.`
          : "One credit sends one proposal. It is charged on send, whether or not the creator accepts."
      }
    >
      <div className="flex flex-col gap-8">
        <Card className="fy-card border-0">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-6">
            <div className="flex items-center gap-4">
              <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-secondary-foreground">
                <CoinsIcon className="size-6" aria-hidden />
              </span>
              <div className="flex flex-col">
                <span className="text-sm text-muted-foreground">Available credits</span>
                <span className="font-number text-4xl font-extrabold text-foreground">
                  {wallet?.balance ?? "—"}
                </span>
              </div>
              {wallet && (wallet.reserved ?? 0) > 0 && (
                <div className="flex flex-col border-l border-border pl-4">
                  <span className="text-sm text-muted-foreground">Reserved</span>
                  <span className="font-number text-2xl font-bold text-foreground">
                    {wallet.reserved}
                  </span>
                  <span className="text-xs text-muted-foreground">held for pending requests</span>
                </div>
              )}
            </div>
            <p className="max-w-sm text-sm text-muted-foreground">
              Creefi takes no percentage of any deal you close. This is the only thing you pay for.
            </p>
          </CardContent>
        </Card>

        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-heading text-xl font-bold">Credit packs</h2>
            {pricing && (
              <p className="text-sm text-muted-foreground">
                Prices include <span className="font-number">{pricing.gstRate}%</span> GST.
              </p>
            )}
          </div>

          {!pricing ? (
            <Alert variant="destructive">
              <AlertTitle>Pricing unavailable</AlertTitle>
              <AlertDescription>
                Could not load the catalogue. Refresh in a moment — nothing has been charged.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {pricing.packs.map((pack) => (
                <Card
                  key={pack.id}
                  className={
                    pack.popular
                      ? "card-elevated relative border-primary/40 ring-1 ring-primary/20"
                      : "border-border"
                  }
                >
                  {pack.popular && (
                    <StatusBadge tone="info" className="absolute -top-2.5 left-5">
                      Most chosen
                    </StatusBadge>
                  )}
                  <CardHeader>
                    <CardTitle className="font-heading">{pack.name}</CardTitle>
                    <CardDescription>
                      <span className="font-number text-3xl font-extrabold text-foreground">
                        {rupees(pack.totalPaise)}
                      </span>
                      <span className="ml-1 text-sm">
                        · <span className="font-number">{pack.credits}</span> credits
                      </span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="flex flex-col gap-2">
                      {(pack.perks ?? []).map((perk) => (
                        <li
                          key={perk}
                          className="flex items-center gap-2 text-sm text-muted-foreground"
                        >
                          <CheckIcon className="size-4 shrink-0 text-primary" aria-hidden />
                          {perk}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <BuyCreditsButton
                      packId={pack.id}
                      label={pack.name}
                      variant={pack.popular ? "default" : "outline"}
                    />
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 font-heading text-xl font-bold">
            <FileTextIcon className="size-5 text-primary" aria-hidden />
            GST invoices
          </h2>
          <Card className="fy-card border-0">
            <CardContent className="flex flex-col py-2">
              {!invoiceList || invoiceList.invoices.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No invoices yet. One is issued automatically for every payment.
                </p>
              ) : (
                invoiceList.invoices.map((invoice, index) => (
                  <div key={invoice.id}>
                    {index > 0 && <Separator />}
                    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="flex flex-col">
                        <span className="font-number text-sm font-medium text-foreground">
                          {invoice.invoiceNumber}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {when(invoice.issuedAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-muted-foreground">
                          base <span className="font-number">{rupees(invoice.subtotalPaise)}</span>
                        </span>
                        <span className="text-muted-foreground">
                          GST <span className="font-number">{rupees(invoice.gstPaise)}</span>
                        </span>
                        <span className="font-number font-bold text-foreground">
                          {rupees(invoice.totalPaise)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 font-heading text-xl font-bold">
            <ReceiptTextIcon className="size-5 text-primary" aria-hidden />
            Credit history
          </h2>
          <Card className="fy-card border-0">
            <CardContent className="flex flex-col py-2">
              {!wallet || wallet.transactions.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No transactions yet. Sending your first proposal will show up here.
                </p>
              ) : (
                wallet.transactions.map((row, index) => (
                  <div key={`${row.createdAt}-${index}`}>
                    {index > 0 && <Separator />}
                    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-foreground">
                          {MOVEMENT_LABEL[row.type] ?? row.type}
                        </span>
                        <span className="text-xs text-muted-foreground">{when(row.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge tone={TONE[row.type] ?? "neutral"}>{row.type}</StatusBadge>
                        <span
                          className={
                            availableDelta(row.type, row.amount).startsWith("+")
                              ? "font-number text-sm font-bold text-emerald-700"
                              : "font-number text-sm font-bold text-foreground"
                          }
                        >
                          {availableDelta(row.type, row.amount)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </PortalShell>
  );
}
