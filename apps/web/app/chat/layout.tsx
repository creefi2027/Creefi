import { DashboardShell } from "@/components/dashboard/DashboardShell";

/** Chat belongs to both parties, so the shell follows the signed-in role. */
export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
