import Link from "next/link";
import { ChevronRightIcon, MessagesSquareIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { TierBadge } from "@/components/creefi/TierBadge";
import type { Tier } from "@/lib/creatorsData";

export interface ThreadSummary {
  threadType: "proposal" | "contact-request";
  threadId: string;
  counterpart: { id: string; name: string; tier?: string };
  origin: "brand-proposal" | "creator-outreach";
  lastMessage?: { text: string; fromMe: boolean; createdAt: string };
  updatedAt: string;
}

const when = (iso: string) => {
  const d = new Date(iso);
  const sameDay = new Date().toDateString() === d.toDateString();
  return d.toLocaleString("en-IN", sameDay ? { timeStyle: "short" } : { dateStyle: "medium" });
};

/**
 * Every open conversation. Names and the last line only — contact details live
 * behind a creator's explicit share, never in a list (CLAUDE.md Section 2).
 */
export function ThreadList({
  threads,
  empty,
  side,
}: {
  threads: ThreadSummary[] | null;
  empty: React.ReactNode;
  side: "brand" | "creator";
}) {
  if (threads === null) {
    return <p className="text-sm text-muted-foreground">Could not load your conversations. Refresh in a moment.</p>;
  }
  if (threads.length === 0) {
    return (
      <Card className="fy-card border-0">
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-secondary-foreground">
            <MessagesSquareIcon className="size-5" aria-hidden />
          </span>
          {empty}
        </CardContent>
      </Card>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {threads.map((t) => (
        <li key={`${t.threadType}-${t.threadId}`}>
          <Link
            href={`/chat/${t.threadType}/${t.threadId}`}
            className="fy-card group flex min-h-16 items-center gap-4 rounded-2xl px-4 py-3 transition-colors hover:bg-secondary/40 focus-visible:outline-2 focus-visible:outline-[#01CFF0]"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#EAF3FF] font-heading text-sm font-bold text-[#012AA6]" aria-hidden>
              {t.counterpart.name
                .split(/\s+/)
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-2">
                <span className="truncate font-semibold text-foreground">{t.counterpart.name}</span>
                {side === "brand" && t.counterpart.tier && <TierBadge tier={t.counterpart.tier as Tier} />}
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                  {t.origin === "brand-proposal"
                    ? side === "brand"
                      ? "Your proposal"
                      : "Their proposal"
                    : side === "brand"
                      ? "Creator reached out"
                      : "You reached out"}
                </span>
              </span>
              <span className="truncate text-sm text-muted-foreground">
                {t.lastMessage ? `${t.lastMessage.fromMe ? "You: " : ""}${t.lastMessage.text}` : "No messages yet — say hello."}
              </span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">{when(t.lastMessage?.createdAt ?? t.updatedAt)}</span>
            <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
