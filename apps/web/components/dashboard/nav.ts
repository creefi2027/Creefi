import {
  BadgeCheckIcon,
  GaugeIcon,
  UsersIcon,
  Building2Icon,
  MessagesSquareIcon,
  SettingsIcon,
  UsersRoundIcon,
  CoinsIcon,
  InboxIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  ReceiptTextIcon,
  ScaleIcon,
  ScrollTextIcon,
  SearchIcon,
  SendIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  UserRoundIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";

export type PortalRole = "brand" | "creator" | "admin";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Admin console sections are tabs on one page, addressed by ?tab=. */
  tab?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const ROLE_HOME: Record<PortalRole, string> = {
  brand: "/client/dashboard",
  creator: "/creator/dashboard",
  admin: "/admin",
};

export const ROLE_LABEL: Record<PortalRole, string> = {
  brand: "Brand",
  creator: "Creator",
  admin: "Admin",
};

export const NAV: Record<PortalRole, NavGroup[]> = {
  brand: [
    {
      label: "Menu",
      items: [
        { label: "Overview", href: "/client/dashboard", icon: LayoutDashboardIcon },
        { label: "Find creators", href: "/directory", icon: SearchIcon },
        { label: "Proposals", href: "/client/proposals", icon: SendIcon },
        { label: "Creator requests", href: "/client/requests", icon: UsersRoundIcon },
        { label: "Messages", href: "/client/messages", icon: MessagesSquareIcon },
        { label: "Credits", href: "/client/credits", icon: CoinsIcon },
      ],
    },
    {
      label: "General",
      items: [
        { label: "Settings", href: "/client/settings", icon: SettingsIcon },
        { label: "Pricing", href: "/pricing", icon: ReceiptTextIcon },
        { label: "Trust & safety", href: "/trust", icon: ShieldCheckIcon },
        { label: "Help", href: "/contact", icon: LifeBuoyIcon },
      ],
    },
  ],
  creator: [
    {
      label: "Menu",
      items: [
        { label: "Overview", href: "/creator/dashboard", icon: LayoutDashboardIcon },
        { label: "Inbox", href: "/creator/proposals", icon: InboxIcon },
        { label: "Messages", href: "/creator/messages", icon: MessagesSquareIcon },
        { label: "Brands", href: "/creator/brands", icon: Building2Icon },
        { label: "Profile", href: "/creator/profile", icon: UserRoundIcon },
      ],
    },
    {
      label: "General",
      items: [
        { label: "Settings", href: "/creator/settings", icon: SettingsIcon },
        { label: "Verification", href: "/creator/settings#verification", icon: BadgeCheckIcon },
        { label: "Trust & safety", href: "/trust", icon: ShieldCheckIcon },
        { label: "Help", href: "/contact", icon: LifeBuoyIcon },
      ],
    },
  ],
  admin: [
    {
      label: "Menu",
      items: [
        { label: "Overview", href: "/admin", icon: LayoutDashboardIcon },
        { label: "Verification", href: "/admin?tab=verification#console", icon: BadgeCheckIcon, tab: "verification" },
        { label: "Credit ledger", href: "/admin?tab=ledger#console", icon: WalletIcon, tab: "ledger" },
        { label: "Disputes", href: "/admin?tab=disputes#console", icon: ScaleIcon, tab: "disputes" },
        { label: "Accounts", href: "/admin?tab=accounts#console", icon: UsersIcon, tab: "accounts" },
      ],
    },
    {
      label: "General",
      items: [
        { label: "Boost weights", href: "/admin?tab=boost#console", icon: SlidersHorizontalIcon, tab: "boost" },
        { label: "Send limits", href: "/admin?tab=limits#console", icon: GaugeIcon, tab: "limits" },
        { label: "Pricing", href: "/admin?tab=pricing#console", icon: ReceiptTextIcon, tab: "pricing" },
        { label: "Audit log", href: "/admin?tab=audit#console", icon: ScrollTextIcon, tab: "audit" },
      ],
    },
  ],
};

/** Which nav item a URL belongs to — one rule shared by sidebar and tab bar. */
export function isActive(item: NavItem, pathname: string, tab: string | null): boolean {
  const path = item.href.split(/[?#]/)[0];
  if (item.tab !== undefined) return pathname === path && tab === item.tab;
  // An in-page anchor (e.g. Verification → /creator/settings#verification) is a
  // shortcut into another item's page; that page's own item owns the highlight.
  if (item.href.includes("#")) return false;
  if (path === "/admin") return pathname === "/admin" && !tab;
  return pathname === path || pathname.startsWith(`${path}/`);
}
