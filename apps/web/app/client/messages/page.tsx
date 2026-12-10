import Link from "next/link";
import { PortalShell } from "@/components/layout/PortalShell";
import { ThreadList, type ThreadSummary } from "@/components/portal/ThreadList";
import { apiGet } from "@/lib/apiServer";

export default async function BrandMessagesPage() {
  const data = await apiGet<{ threads: ThreadSummary[] }>("/threads").catch(() => null);
  return (
    <PortalShell
      title="Messages"
      eyebrow="Brand portal"
      description="Every conversation that is open: creators who accepted your proposal, and creators who reached out to you."
    >
      <ThreadList
        side="brand"
        threads={data?.threads ?? null}
        empty={
          <>
            <p className="font-semibold">No open conversations yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              A chat opens when a creator accepts your proposal, or when one reaches out to you.{" "}
              <Link href="/directory" className="font-semibold text-primary underline-offset-4 hover:underline">
                Find creators
              </Link>
            </p>
          </>
        }
      />
    </PortalShell>
  );
}
