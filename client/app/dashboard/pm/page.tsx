"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useJson } from "@/lib/use-json"
import { PageHeader, Stat } from "@/components/page-header"
import { AttentionList, daysUntil, dueWords, greeting, todayLong, type AttentionItem } from "@/components/attention-list"
import { ActivityFeed } from "@/components/activity-feed"
import { StatusBadge } from "@/components/status-badge"
import { UpcomingMeetingsWidget } from "@/components/dashboard/upcoming-meetings-widget"

interface Stats {
  activeProjectsCount: number
  delayedProjectsCount: number
  teamUtilization: number
  milestonesOnTime: number
  milestonesDelayed: number
  developerUtilizations: { id: number; name: string; utilization: number }[]
}
interface Milestone {
  id: number
  name: string
  project: string
  status: string
  duedate: string
  owner: string
  subtask_count: number
  subtask_completed: number
}
interface Project {
  id: number
  name: string
  client: string
  progress: number
  deadline: string
  team: number
  status: string
}

/** Late, due soon or on track, from the deadline and how far along the work is. */
function scheduleOf(p: Project) {
  if (p.status !== "in_progress") return p.status
  const d = daysUntil(p.deadline)
  if (d < 0) return "late"
  return d <= 14 && p.progress < 80 ? "due_soon" : "on_track"
}

export default function PMDashboard() {
  const { user, isLoggedIn } = useAuth()
  const router = useRouter()
  const ok = isLoggedIn && user?.role === "pm"
  const q = ok ? `?userId=${user!.id}` : ""
  const stats = useJson<Stats | null>(ok ? `/api/pm-dashboard-stats${q}` : null, null)
  const milestones = useJson<Milestone[]>(ok ? `/api/pm-milestones${q}` : null, [])
  const projects = useJson<Project[]>(ok ? `/api/pm-projects${q}` : null, [])

  useEffect(() => {
    if (!ok) router.push("/")
  }, [ok, router])
  if (!ok) return null

  const open = (milestones.data ?? []).filter((m) => m.status !== "done" && m.duedate)
  const late = open.filter((m) => daysUntil(m.duedate) < 0)
  const soon = open.filter((m) => daysUntil(m.duedate) >= 0 && daysUntil(m.duedate) <= 7)
  const active = (projects.data ?? []).filter((p) => p.status === "in_progress")
  const signOff = active.filter((p) => Number(p.progress) >= 100)

  const items: AttentionItem[] = [
    ...late.map((m) => ({
      key: `late${m.id}`,
      tone: "bad" as const,
      title: `${m.name} is ${dueWords(m.duedate)}`,
      detail: `${m.project} · ${m.subtask_completed}/${m.subtask_count} tasks done`,
      href: "/dashboard/pm/milestones",
      action: "Unblock",
    })),
    ...soon.map((m) => ({
      key: `soon${m.id}`,
      tone: "stale" as const,
      title: `${m.name} ${dueWords(m.duedate)}`,
      detail: `${m.project} · ${m.subtask_completed}/${m.subtask_count} tasks done`,
      href: "/dashboard/pm/milestones",
      action: "Check",
    })),
    ...signOff.map((p) => ({
      key: `sign${p.id}`,
      tone: "info" as const,
      title: `${p.name} is ready to sign off`,
      detail: `${p.client} · every milestone is done`,
      href: `/dashboard/pm/projects/${p.id}`,
      action: "Sign off",
    })),
  ]

  const busiest = [...(stats.data?.developerUtilizations ?? [])].sort((a, b) => b.utilization - a.utilization)
  const error = stats.error || milestones.error || projects.error

  return (
    <div className="min-h-full">
      <PageHeader title={greeting(user?.name)} subtitle={todayLong()} />
      <div className="space-y-6 p-4 md:p-8">
        {error && <p className="text-sm text-bad">{error}</p>}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Projects running" value={active.length} hint={`${stats.data?.delayedProjectsCount ?? 0} delayed`} />
          <Stat label="Late milestones" value={late.length} tone={late.length ? "bad" : "ok"} hint={late.length ? "Need a decision" : "None late"} />
          <Stat label="Due this week" value={soon.length} tone={soon.length ? "stale" : undefined} />
          <Stat label="Your load" value={`${stats.data?.teamUtilization ?? "–"}%`} hint="Active projects out of a 5-project limit" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-6">
            {milestones.loading || projects.loading ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <Loader2 size={16} className="animate-spin" aria-hidden /> Checking your projects…
              </p>
            ) : (
              <AttentionList items={items} allClear="Every milestone is on track." />
            )}

            <section className="rounded-lg border border-border bg-card p-4 md:p-5">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-base font-semibold text-foreground">Your projects</h2>
                <Link href="/dashboard/pm/projects" className="text-sm text-primary hover:underline">
                  See all
                </Link>
              </div>
              {active.length === 0 ? (
                <p className="text-sm text-muted-foreground">No projects running. New ones arrive when an admin approves a proposal.</p>
              ) : (
                <ul className="space-y-4">
                  {active.map((p) => (
                    <li key={p.id}>
                      <Link href={`/dashboard/pm/projects/${p.id}`} className="group block">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-foreground group-hover:text-primary">{p.name}</span>
                          <StatusBadge status={scheduleOf(p)} />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {p.client} · {p.team} on the team · {dueWords(p.deadline).replace("due", "deadline")}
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
            <ActivityFeed limit={8} title="What happened lately" />
          </div>

          <div className="space-y-6">
            <UpcomingMeetingsWidget userId={user!.id} role="pm" />
            {busiest.length > 0 && (
              <section className="rounded-lg border border-border bg-card p-4 md:p-5">
                <h2 className="mb-1 text-base font-semibold text-foreground">Who has room</h2>
                <p className="mb-3 text-xs text-muted-foreground">Active projects each developer is on, out of a 3-project limit.</p>
                <ul className="space-y-2">
                  {busiest.map((d) => (
                    <li key={d.id} className="flex items-center gap-3 text-sm">
                      <span className="w-32 shrink-0 truncate text-foreground">{d.name}</span>
                      <span className="h-2 flex-1 rounded-full bg-secondary">
                        <span className="block h-2 rounded-full bg-primary" style={{ width: `${d.utilization}%` }} />
                      </span>
                      <span className="w-10 text-right tabular-nums text-muted-foreground">{d.utilization}%</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
