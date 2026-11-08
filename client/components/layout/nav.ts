import {
  Briefcase,
  Calendar,
  CheckSquare,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  LineChart,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react"
import type { UserRole } from "@/lib/auth-context"

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  /** Shown in the phone bottom bar (max 5 per role). */
  primary?: boolean
}

export const NAV: Record<UserRole, NavItem[]> = {
  admin: [
    { label: "Today", href: "/dashboard/admin", icon: LayoutDashboard, primary: true },
    { label: "Proposals", href: "/dashboard/admin/proposals", icon: FileText, primary: true },
    { label: "Projects", href: "/dashboard/admin/projects", icon: Briefcase, primary: true },
    { label: "Clients", href: "/dashboard/admin/clients", icon: Users, primary: true },
    { label: "Invoices", href: "/dashboard/admin/invoices", icon: CreditCard },
    { label: "Team", href: "/dashboard/admin/team", icon: UsersRound },
    { label: "Meetings", href: "/dashboard/admin/meetings", icon: Calendar, primary: true },
    { label: "Reports", href: "/dashboard/admin/reports", icon: LineChart },
  ],
  pm: [
    { label: "Today", href: "/dashboard/pm", icon: LayoutDashboard, primary: true },
    { label: "Projects", href: "/dashboard/pm/projects", icon: Briefcase, primary: true },
    { label: "Milestones", href: "/dashboard/pm/milestones", icon: CheckSquare, primary: true },
    { label: "Meetings", href: "/dashboard/pm/meetings", icon: Calendar, primary: true },
    { label: "Reports", href: "/dashboard/pm/reports", icon: LineChart, primary: true },
  ],
  developer: [
    { label: "Today", href: "/dashboard/developer", icon: LayoutDashboard, primary: true },
    { label: "My tasks", href: "/dashboard/developer/tasks", icon: ClipboardList, primary: true },
    { label: "Projects", href: "/dashboard/developer/projects", icon: Briefcase, primary: true },
    { label: "Meetings", href: "/dashboard/developer/meetings", icon: Calendar, primary: true },
  ],
  client: [
    { label: "Overview", href: "/dashboard/client", icon: LayoutDashboard, primary: true },
    { label: "Proposals", href: "/dashboard/client/proposals", icon: FileText, primary: true },
    { label: "Projects", href: "/dashboard/client/projects", icon: Briefcase, primary: true },
    { label: "Meetings", href: "/dashboard/client/meetings", icon: Calendar, primary: true },
    { label: "Invoices", href: "/dashboard/client/invoices", icon: CreditCard, primary: true },
  ],
}

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Admin",
  pm: "Project manager",
  developer: "Developer",
  client: "Client",
}

/** The nav item a path belongs to: the longest href that prefixes it. */
export function activeHref(items: NavItem[], path: string) {
  return items
    .filter((i) => path === i.href || path.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href
}
