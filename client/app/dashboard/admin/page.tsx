"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useJson } from "@/lib/use-json"
import { PageHeader, Stat, money } from "@/components/page-header"
import { AttentionList, greeting, todayLong, type AttentionItem } from "@/components/attention-list"
import { ActivityFeed } from "@/components/activity-feed"
import { UpcomingMeetingsWidget } from "@/components/dashboard/upcoming-meetings-widget"
import { Button } from "@/components/ui/button"
import type { InvoiceRow } from "@/app/api/invoices/route"

interface Stats {
  totalClients: number
  activeProjects: number
  pendingProposals: number
  activeUsers: number
}
interface Proposal {
  id: number
  client: string
  title: string
  status: string
  value: number | null
  date: string
  pmid: number | null
}

export default function AdminDashboard() {
  const { user, isLoggedIn } = useAuth()
  const router = useRouter()
  const ok = isLoggedIn && user?.role === "admin"
  const stats = useJson<Stats | null>(ok ? "/api/admin-dashboard-stats" : null, null)
  const proposals = useJson<Proposal[]>(ok ? "/api/proposals" : null, [])
  const invoices = useJson<InvoiceRow[]>(ok ? "/api/invoices" : null, [])

  useEffect(() => {
    if (!ok) router.push("/")
  }, [ok, router])
  if (!ok) return null

  const props = proposals.data ?? []
  const invs = invoices.data ?? []
  const submitted = props.filter((p) => p.status === "submitted")
  const overdue = invs.filter((i) => i.status === "overdue")
  const year = String(new Date().getFullYear())

  const items: AttentionItem[] = [
    ...overdue.map((i) => ({
      key: `inv${i.id}`,
      tone: "bad" as const,
      title: `${i.client} owes ${money(i.amount)}`,
      detail: `Invoice #${i.id} for ${i.project} · ${i.daysoverdue} day${i.daysoverdue === 1 ? "" : "s"} late`,
      href: "/dashboard/admin/invoices",
      action: "Chase",
    })),
    ...submitted.map((p) => ({
      key: `prop${p.id}`,
      tone: "info" as const,
      title: `Review "${p.title}"`,
      detail: `${p.client} · ${p.value ? money(p.value) : "no budget given"} · sent ${p.date}`,
      href: "/dashboard/admin/proposals",
      action: "Review",
    })),
    ...props
      .filter((p) => p.status === "in_progress" && !p.pmid)
      .map((p) => ({
        key: `pm${p.id}`,
        tone: "stale" as const,
        title: `"${p.title}" has no project manager`,
        detail: p.client,
        href: "/dashboard/admin/proposals",
        action: "Assign",
      })),
  ]

  const loading = proposals.loading || invoices.loading
  const error = proposals.error || invoices.error || stats.error

  return (
    <div className="min-h-full">
      <PageHeader
        title={greeting(user?.name)}
        subtitle={todayLong()}
        actions={
          <Button asChild variant="outline" className="min-h-11 sm:min-h-9">
            <Link href="/dashboard/admin/reports">Reports</Link>
          </Button>
        }
      />
      <div className="space-y-6 p-4 md:p-8">
        {error && <p className="text-sm text-bad">{error}</p>}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat
            label="Proposals to review"
            value={submitted.length}
            hint={`${money(submitted.reduce((s, p) => s + Number(p.value || 0), 0))} in the pipeline`}
          />
          <Stat label="Active projects" value={stats.data?.activeProjects ?? "–"} hint={`${stats.data?.totalClients ?? "–"} clients`} />
          <Stat
            label="Overdue"
            value={money(overdue.reduce((s, i) => s + Number(i.amount), 0))}
            hint={overdue.length ? `${overdue.length} invoice${overdue.length === 1 ? "" : "s"} late` : "Nothing late"}
            tone={overdue.length ? "bad" : undefined}
          />
          <Stat
            label={`Collected in ${year}`}
            value={money(invs.filter((i) => i.status === "paid" && (i.paid ?? "").startsWith(year)).reduce((s, i) => s + Number(i.amount), 0))}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-6">
            {loading ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <Loader2 size={16} className="animate-spin" aria-hidden /> Checking what needs you…
              </p>
            ) : (
              <AttentionList items={items} max={8} allClear="No proposals waiting and no late invoices." />
            )}
            <ActivityFeed limit={8} title="What happened lately" />
          </div>
          <div>
            <UpcomingMeetingsWidget userId={user!.id} role="admin" />
          </div>
        </div>
      </div>
    </div>
  )
}
