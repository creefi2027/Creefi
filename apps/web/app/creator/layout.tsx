import { DashboardShell } from "@/components/dashboard/DashboardShell";

/** Portal chrome stays mounted across navigation; each page renders its own heading. */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="creator">{children}</DashboardShell>;
}
