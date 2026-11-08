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

interface Task {
  id: number
  title: string
  project: string
  due: string | null
  status: string
  priority: string
  milestone: string
}
interface Project {
  id: number
  name: string
  client: string
  status: string
  currentmilestone: string | null
}

const PRIORITY: Record<string, number> = { High: 0, Medium: 1, Low: 2 }
const byDue = (a: Task, b: Task) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || (PRIORITY[a.priority] ?? 3) - (PRIORITY[b.priority] ?? 3)

export default function DeveloperDashboard() {
  const { user, isLoggedIn } = useAuth()
  const router = useRouter()
  const ok = isLoggedIn && user?.role === "developer"
  const q = ok ? `?userId=${user!.id}` : ""
  const tasks = useJson<Task[]>(ok ? `/api/developer-tasks${q}` : null, [])
  const projects = useJson<Project[]>(ok ? `/api/developer-projects${q}` : null, [])

  useEffect(() => {
    if (!ok) router.push("/")
  }, [ok, router])
  if (!ok) return null

  const open = (tasks.data ?? []).filter((t) => t.status !== "done").sort(byDue)
  const overdue = open.filter((t) => t.due && daysUntil(t.due) < 0)
  const doing = open.filter((t) => t.status === "in_progress" && !overdue.includes(t))
  const thisWeek = open.filter((t) => t.status !== "in_progress" && t.due && daysUntil(t.due) >= 0 && daysUntil(t.due) <= 7)
  const doneCount = (tasks.data ?? []).length - open.length

  const row = (t: Task, tone: AttentionItem["tone"], action: string): AttentionItem => ({
    key: `t${t.id}`,
    tone,
    title: t.title,
    detail: `${t.project} · ${t.priority} priority${t.due ? ` · ${dueWords(t.due)}` : ""}`,
    href: "/dashboard/developer/tasks",
    action,
  })
  const items = [
    ...overdue.map((t) => row(t, "bad", "Finish")),
    ...doing.map((t) => row(t, "info", "Continue")),
    ...thisWeek.map((t) => row(t, "stale", "Start")),
  ]
  const upNext = open.filter((t) => !items.some((i) => i.key === `t${t.id}`)).slice(0, 4)
  const error = tasks.error || projects.error

  return (
    <div className="min-h-full">
      <PageHeader title={greeting(user?.name)} subtitle={todayLong()} />
      <div className="space-y-6 p-4 md:p-8">
        {error && <p className="text-sm text-bad">{error}</p>}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Overdue" value={overdue.length} tone={overdue.length ? "bad" : "ok"} hint={overdue.length ? "Finish or flag these first" : "Nothing late"} />
          <Stat label="In progress" value={doing.length + overdue.filter((t) => t.status === "in_progress").length} />
          <Stat label="Due this week" value={thisWeek.length} tone={thisWeek.length ? "stale" : undefined} />
          <Stat label="Done" value={doneCount} hint={`of ${(tasks.data ?? []).length} tasks`} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-6">
            {tasks.loading ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <Loader2 size={16} className="animate-spin" aria-hidden /> Loading your tasks…
              </p>
            ) : (
              <AttentionList items={items} title="Your work today" max={8} allClear="Nothing late or due this week." />
            )}
            {upNext.length > 0 && (
              <section className="rounded-lg border border-border bg-card p-4 md:p-5">
                <div className="mb-3 flex items-baseline justify-between">
                  <h2 className="text-base font-semibold text-foreground">Up next</h2>
                  <Link href="/dashboard/developer/tasks" className="text-sm text-primary hover:underline">
                    All tasks
                  </Link>
                </div>
                <ul className="divide-y divide-border text-sm">
                  {upNext.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="min-w-0">
                        <span className="block truncate text-foreground">{t.title}</span>
                        <span className="block text-xs text-muted-foreground">
                          {t.project}
                          {t.due ? ` · ${dueWords(t.due)}` : ""}
                        </span>
                      </span>
                      <StatusBadge status={t.status} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <ActivityFeed limit={8} title="What happened lately" />
          </div>

          <div className="space-y-6">
            <UpcomingMeetingsWidget userId={user!.id} role="developer" />
            <section className="rounded-lg border border-border bg-card p-4 md:p-5">
              <h2 className="mb-3 text-base font-semibold text-foreground">Projects you're on</h2>
              {(projects.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {projects.loading ? "Loading…" : "None yet."}
                </p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {projects.data!.map((p) => (
                    <li key={p.id}>
                      <Link href={`/dashboard/developer/projects/${p.id}`} className="group flex items-center justify-between gap-2">
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground group-hover:text-primary">{p.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {p.client}
                            {p.currentmilestone ? ` · now: ${p.currentmilestone}` : ""}
                          </span>
                        </span>
                        <StatusBadge status={p.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
