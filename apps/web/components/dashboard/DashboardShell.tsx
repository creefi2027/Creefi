import { apiGet } from "@/lib/apiServer";
import { getRole } from "@/lib/session";
import { Sidebar } from "./Sidebar";
import { Topbar, type AttentionItem } from "./Topbar";
import { MobileTabBar } from "./MobileTabBar";
import type { PortalRole } from "./nav";

interface Me {
  user: { id: string; role: PortalRole; email: string };
}
interface ProposalRow {
  id: string;
  creator?: { displayName: string };
  brand?: { companyName: string };
  expiresAt?: string;
}
interface ProposalList {
  proposals: ProposalRow[];
  total: number;
}

const shortDate = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/**
 * What is waiting on this user right now, from live data. Each source degrades
 * on its own; a failed call just contributes nothing to the tray.
 */
async function attentionFor(role: PortalRole): Promise<AttentionItem[]> {
  if (role === "brand") {
    const [accepted, wallet] = await Promise.all([
      apiGet<ProposalList>("/proposals?status=accepted&limit=4").catch(() => null),
      apiGet<{ balance: number }>("/credits/balance").catch(() => null),
    ]);
    const items: AttentionItem[] = (accepted?.proposals ?? []).map((p) => ({
      id: p.id,
      title: `${p.creator?.displayName ?? "A creator"} accepted your brief`,
      detail: "Chat is open. Contact stays private until they share it.",
      href: `/chat/proposal/${p.id}`,
    }));
    if (wallet && wallet.balance === 0) {
      items.unshift({
        id: "credits",
        title: "You are out of credits",
        detail: "Top up to send your next proposal.",
        href: "/client/credits",
      });
    }
    return items;
  }

  if (role === "creator") {
    const inbox = await apiGet<ProposalList>("/proposals/inbox?status=sent&limit=5").catch(() => null);
    return (inbox?.proposals ?? []).map((p) => ({
      id: p.id,
      title: `Brief from ${p.brand?.companyName ?? "a brand"}`,
      detail: p.expiresAt ? `Reply before ${shortDate(p.expiresAt)}` : "Waiting for your reply",
      href: "/creator/proposals",
    }));
  }

  const [queue, disputes, recon] = await Promise.all([
    apiGet<{ total: number }>("/admin/verification-queue").catch(() => null),
    apiGet<{ total: number }>("/admin/disputes").catch(() => null),
    apiGet<{ ok: boolean; mismatches: unknown[] }>("/admin/credit-reconciliation").catch(() => null),
  ]);
  const items: AttentionItem[] = [];
  if (recon && !recon.ok)
    items.push({
      id: "recon",
      title: `Ledger mismatch in ${recon.mismatches.length} wallet(s)`,
      detail: "Investigate before any adjustment.",
      href: "/admin?tab=ledger#console",
    });
  if (queue?.total)
    items.push({
      id: "queue",
      title: `${queue.total} verification request${queue.total === 1 ? "" : "s"}`,
      detail: "Waiting for review.",
      href: "/admin?tab=verification#console",
    });
  if (disputes?.total)
    items.push({
      id: "disputes",
      title: `${disputes.total} open dispute${disputes.total === 1 ? "" : "s"}`,
      detail: "Escrow deals waiting on a decision.",
      href: "/admin?tab=disputes#console",
    });
  return items;
}

/**
 * Portal chrome for all three roles (Fernly-style): sidebar with grouped nav,
 * sticky top bar, and a floating tab bar on phones. Lives in each portal's
 * layout so it stays mounted across navigation and loading states.
 *
 * `role` is the portal being rendered; the API still checks the real role on
 * every data call (Rule 8) — this only picks which navigation to draw.
 */
export async function DashboardShell({
  role: portalRole,
  children,
}: {
  role?: PortalRole;
  children: React.ReactNode;
}) {
  const role: PortalRole = portalRole ?? (await getRole()) ?? "brand";
  const [me, attention] = await Promise.all([
    apiGet<Me>("/auth/me").catch(() => null),
    attentionFor(role),
  ]);
  const email = me?.user.email ?? "";
  const name = email ? email.split("@")[0] : "Your account";

  return (
    <div className="fy flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <Sidebar role={role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar role={role} name={name} email={email} attention={attention} />
        <main id="main" className="flex-1 px-4 pb-32 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          <div className="mx-auto w-full max-w-[1320px]">{children}</div>
        </main>
      </div>
      <MobileTabBar role={role} />
    </div>
  );
}
