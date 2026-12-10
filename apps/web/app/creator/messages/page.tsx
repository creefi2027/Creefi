import Link from "next/link";
import { PortalShell } from "@/components/layout/PortalShell";
import { ThreadList, type ThreadSummary } from "@/components/portal/ThreadList";
import { apiGet } from "@/lib/apiServer";

export default async function CreatorMessagesPage() {
  const data = await apiGet<{ threads: ThreadSummary[] }>("/threads").catch(() => null);
  return (
    <PortalShell
      title="Messages"
      eyebrow="Creator portal"
      description="Your open conversations. Brands still see no phone, email or handle unless you share it in the chat."
    >
      <ThreadList
        side="creator"
        threads={data?.threads ?? null}
        empty={
          <>
            <p className="font-semibold">No open conversations yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Accept a proposal from your{" "}
              <Link href="/creator/proposals" className="font-semibold text-primary underline-offset-4 hover:underline">
                inbox
              </Link>{" "}
              or{" "}
              <Link href="/creator/brands" className="font-semibold text-primary underline-offset-4 hover:underline">
                reach out to a brand
              </Link>
              .
            </p>
          </>
        }
      />
    </PortalShell>
  );
}
