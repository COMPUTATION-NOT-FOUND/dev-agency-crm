"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useJson } from "@/lib/use-json"
import { PageHeader, Stat, money } from "@/components/page-header"
import { AttentionList, dueWords, greeting, todayLong, type AttentionItem } from "@/components/attention-list"
import { ActivityFeed } from "@/components/activity-feed"
import { StatusBadge } from "@/components/status-badge"
import { UpcomingMeetingsWidget } from "@/components/dashboard/upcoming-meetings-widget"
import { Button } from "@/components/ui/button"

interface Invoice {
  id: number
  project: string
  amount: number
  date: string
  due: string
  paid: string | null
  status: string
}
interface Proposal {
  id: number
  title: string
  amount: number | null
  status: string
  date: string
  admincomments?: string | null
}
interface Project {
  id: number
  name: string
  progress: number
  status: string
  deadline: string
}

export default function ClientDashboard() {
  const { user, isLoggedIn } = useAuth()
  const router = useRouter()
  const ok = isLoggedIn && user?.role === "client"
  const q = ok ? `?userId=${user!.id}` : ""
  const invoices = useJson<Invoice[]>(ok ? "/api/client-invoices" : null, [])
  const proposals = useJson<Proposal[]>(ok ? `/api/client-proposals${q}` : null, [])
  const projects = useJson<Project[]>(ok ? `/api/client-projects${q}` : null, [])

  useEffect(() => {
    if (!ok) router.push("/")
  }, [ok, router])
  if (!ok) return null

  const unpaid = (invoices.data ?? []).filter((i) => i.status === "pending" || i.status === "overdue")
  const owed = unpaid.reduce((s, i) => s + Number(i.amount), 0)
  const props = proposals.data ?? []
  const running = (projects.data ?? []).filter((p) => p.status === "in_progress")

  const items: AttentionItem[] = [
    ...unpaid.map((i) => ({
      key: `inv${i.id}`,
      tone: i.status === "overdue" ? ("bad" as const) : ("stale" as const),
      title: `Pay ${money(i.amount)} for ${i.project}`,
      detail: `Invoice #${i.id} · ${i.status === "overdue" ? dueWords(i.due).replace("late", "overdue") : dueWords(i.due)}`,
      href: "/dashboard/client/invoices",
      action: "Pay",
    })),
    ...props
      .filter((p) => p.status === "draft")
      .map((p) => ({
        key: `draft${p.id}`,
        tone: "info" as const,
        title: `Finish your proposal "${p.title}"`,
        detail: "Still a draft. We can't quote until you send it.",
        href: "/dashboard/client/proposals",
        action: "Finish",
      })),
    ...props
      .filter((p) => p.status === "rejected")
      .map((p) => ({
        key: `rej${p.id}`,
        tone: "info" as const,
        title: `"${p.title}" was turned down`,
        detail: p.admincomments || "See the reason and send a new version.",
        href: "/dashboard/client/proposals",
        action: "Read why",
      })),
  ]
  const loading = invoices.loading || proposals.loading || projects.loading
  const error = invoices.error || proposals.error || projects.error

  return (
    <div className="min-h-full">
      <PageHeader
        title={greeting(user?.name)}
        subtitle={todayLong()}
        actions={
          <Button asChild className="min-h-11 sm:min-h-9">
            <Link href="/dashboard/client/proposals">Request a project</Link>
          </Button>
        }
      />
      <div className="space-y-6 p-4 md:p-8">
        {error && <p className="text-sm text-bad">{error}</p>}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat
            label="You owe"
            value={money(owed)}
            tone={unpaid.some((i) => i.status === "overdue") ? "bad" : undefined}
            hint={unpaid.length ? `${unpaid.length} unpaid invoice${unpaid.length === 1 ? "" : "s"}` : "All paid up"}
          />
          <Stat label="Projects running" value={running.length} />
          <Stat label="Proposals waiting" value={props.filter((p) => p.status === "submitted").length} hint="Being reviewed by us" />
          <Stat
            label="Paid so far"
            value={money((invoices.data ?? []).filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.amount), 0))}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-6">
            {loading ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <Loader2 size={16} className="animate-spin" aria-hidden /> Loading your account…
              </p>
            ) : (
              <AttentionList items={items} allClear="Nothing needs you. We'll let you know when a milestone is ready." />
            )}

            <section className="rounded-lg border border-border bg-card p-4 md:p-5">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-base font-semibold text-foreground">Your projects</h2>
                <Link href="/dashboard/client/projects" className="text-sm text-primary hover:underline">
                  See all
                </Link>
              </div>
              {(projects.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No projects yet. Send a proposal to get started.
                </p>
              ) : (
                <ul className="space-y-4">
                  {projects.data!.map((p) => (
                    <li key={p.id}>
                      <Link href={`/dashboard/client/projects/${p.id}`} className="group block">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-foreground group-hover:text-primary">{p.name}</span>
                          <StatusBadge status={p.status} />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {p.progress}% done
                          {p.status === "in_progress" && p.deadline ? ` · ${dueWords(p.deadline).replace("due", "deadline")}` : ""}
                        </p>
                        <div className="mt-2 h-2 rounded-full bg-secondary" role="progressbar" aria-valuenow={p.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.name} progress`}>
                          <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.min(100, p.progress)}%` }} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
          <div className="space-y-6">
            <UpcomingMeetingsWidget userId={user!.id} role="client" />
            <ActivityFeed limit={6} title="Latest on your projects" />
          </div>
        </div>
      </div>
    </div>
  )
}
