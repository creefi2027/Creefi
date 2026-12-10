import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import { RiseTitle } from "@/components/dashboard/RiseTitle";
import { Magnetic } from "@/components/dashboard/Magnetic";

interface PortalShellProps {
  title: string;
  description: string;
  eyebrow?: string;
  action?: { href: string; label: string };
  children: React.ReactNode;
}

/**
 * Page heading for a portal page. The chrome itself (sidebar, top bar, tab bar)
 * is DashboardShell, mounted once in each portal's layout.
 */
export function PortalShell({ title, description, eyebrow, action, children }: PortalShellProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-3xl flex-col gap-1.5">
          {eyebrow && (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--fy-a)]">{eyebrow}</p>
          )}
          <RiseTitle
            text={title}
            className="text-[1.75rem] font-semibold leading-tight tracking-[-0.03em] text-[var(--fy-ink)] sm:text-[2.1rem]"
          />
          <p className="text-sm text-[var(--fy-mute)] sm:text-[0.95rem]">{description}</p>
        </div>
        {action && (
          <Magnetic>
            <Link
              href={action.href}
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-[var(--fy-ink)] pl-5 pr-1.5 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(10,24,56,0.6)] transition-colors hover:bg-[var(--fy-deep)]"
            >
              {action.label}
              <span className="fy-arrow grid size-8 place-items-center rounded-full bg-white text-[var(--fy-ink)]">
                <ArrowUpRightIcon className="size-4" aria-hidden />
              </span>
            </Link>
          </Magnetic>
        )}
      </div>
      {children}
    </div>
  );
}
