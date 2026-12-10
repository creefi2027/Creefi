import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, LockIcon, ShieldCheckIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PortalShell } from "@/components/layout/PortalShell";
import { ChatComposer } from "@/components/chat/ChatComposer";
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

interface Thread {
  messages: MessageView[];
  brandName: string;
  creatorName: string;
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
