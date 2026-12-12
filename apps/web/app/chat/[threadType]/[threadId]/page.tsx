import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, LockIcon, MailIcon, PhoneIcon, ShieldCheckIcon, AtSignIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PortalShell } from "@/components/layout/PortalShell";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { CreatorContactPanel } from "@/components/chat/ContactPanel";
import { ApiError, apiGet } from "@/lib/apiServer";
import { getRole } from "@/lib/session";
import { cn } from "@/lib/utils";

interface MessageView {
  id: string;
  text: string;
  createdAt: string;
  mine: boolean;
  senderRole: "brand" | "creator";
}

type Field = "phone" | "email" | "handle";

type ContactState =
  | { side: "creator"; share: { revealId: string; sharedFields: Field[] } | null; onFile: Field[] }
  | { side: "brand"; contact: { phone?: string; email?: string; handle?: string } | null };

interface Thread {
  messages: MessageView[];
  brandName: string;
  creatorName: string;
  contactState?: ContactState;
}

const THREAD_TYPES = ["proposal", "contact-request"];

const at = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/**
 * Masked in-platform chat — PRD 7.2 / 7.3, CLAUDE.md Section 6.5.
 *
 * The API decides whether this thread is open and whether the caller is one of
 * its two parties. A 403 here is the gate working, so it renders as an
 * explanation rather than an error page.
 */
export default async function ChatPage({
  params: paramsPromise,
}: {
  params: Promise<{ threadType: string; threadId: string }>;
}) {
  const params = await paramsPromise;
  if (!THREAD_TYPES.includes(params.threadType)) notFound();

  const role = await getRole();
  const backHref = role === "brand" ? "/client/proposals" : "/creator/proposals";

  let thread: Thread | null = null;
  let locked = false;
  let error: string | null = null;

  try {
    thread = await apiGet<Thread>(`/chat/${params.threadType}/${params.threadId}/messages`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) locked = true;
    else error = err instanceof ApiError ? err.message : "Could not load this conversation.";
  }

  const other = role === "brand" ? thread?.creatorName : thread?.brandName;

  return (
    <PortalShell
      eyebrow="Masked chat"
      title={other ? `Conversation with ${other}` : "Conversation"}
      description="Messages stay on Creefi. Contact details are shared separately, and only by the creator."
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col">
        <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2 w-fit">
          <Link href={backHref}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back
          </Link>
        </Button>

        {locked && (
          <Alert>
            <LockIcon />
            <AlertTitle>This conversation is not open</AlertTitle>
            <AlertDescription>
              A chat opens when a creator accepts a proposal, or when a creator reaches out to a
              brand. A pending, declined or withdrawn thread stays closed.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Conversation unavailable</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {thread && (
          <Card className="fy-card border-0">
            <CardHeader>
              <CardTitle className="font-heading">{other}</CardTitle>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheckIcon className="size-3.5 text-primary" aria-hidden />
                Masked chat. Contact details are shared separately, and only by the creator.
              </p>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              {thread.contactState?.side === "creator" && (
                <CreatorContactPanel
                  threadType={params.threadType as "proposal" | "contact-request"}
                  threadId={params.threadId}
                  share={thread.contactState.share}
                  onFile={thread.contactState.onFile}
                />
              )}
              {thread.contactState?.side === "brand" && (
                <BrandContactCard contact={thread.contactState.contact} />
              )}

              <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto rounded-2xl border border-white/90 bg-[#EAF3FF]/60 p-4 shadow-[inset_0_1px_0_#fff]">
                {thread.messages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No messages yet. Say hello.
                  </p>
                ) : (
                  thread.messages.map((message) => (
                    <div
                      key={message.id}
                      className={cn("flex flex-col gap-1", message.mine ? "items-end" : "items-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                          message.mine
                            ? "btn-liquid rounded-br-md"
                            : "rounded-bl-md border border-white bg-white/85 text-[#0A1838] shadow-sm",
                        )}
                      >
                        {message.text}
                      </div>
                      <span className="px-1 text-[0.7rem] text-muted-foreground">
                        {at(message.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <ChatComposer threadType={params.threadType} threadId={params.threadId} />
            </CardContent>
          </Card>
        )}
      </div>
    </PortalShell>
  );
}

/** What this creator has shared with the caller's brand. Null until they choose to. */
function BrandContactCard({
  contact,
}: {
  contact: { phone?: string; email?: string; handle?: string } | null;
}) {
  if (!contact) {
    return (
      <p className="flex items-center gap-2 rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
        <LockIcon className="size-4 shrink-0 text-primary" aria-hidden />
        The creator has not shared contact details with you. Only they can choose to.
      </p>
    );
  }
  const rows = [
    contact.phone && { icon: PhoneIcon, label: "Phone", value: contact.phone, href: `tel:${contact.phone}` },
    contact.email && { icon: MailIcon, label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    contact.handle && { icon: AtSignIcon, label: "Handle", value: contact.handle },
  ].filter(Boolean) as Array<{ icon: typeof PhoneIcon; label: string; value: string; href?: string }>;

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Shared with you by the creator</p>
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {rows.map(({ icon: Icon, label, value, href }) => (
          <li key={label} className="flex items-center gap-2 text-sm text-[#0A1838]">
            <Icon className="size-4 text-emerald-700" aria-hidden />
            <span className="sr-only">{label}:</span>
            {href ? (
              <a href={href} className="font-medium underline-offset-4 hover:underline">
                {value}
              </a>
            ) : (
              <span className="font-medium">{value}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
