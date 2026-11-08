"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  Loader2,
  PlayCircle,
  Receipt,
  ThumbsUp,
  UserCheck,
  XCircle,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth-context"
import type { ActivityItem } from "@/app/api/activity/route"

const EVENT: Record<string, { icon: LucideIcon; tone: string }> = {
  submitted: { icon: FileText, tone: "text-info bg-info-soft" },
  approved: { icon: ThumbsUp, tone: "text-ok bg-ok-soft" },
  rejected: { icon: XCircle, tone: "text-bad bg-bad-soft" },
  pm_assigned: { icon: UserCheck, tone: "text-info bg-info-soft" },
  task_started: { icon: PlayCircle, tone: "text-info bg-info-soft" },
  task_done: { icon: CheckCircle2, tone: "text-ok bg-ok-soft" },
  completed: { icon: CheckCircle2, tone: "text-ok bg-ok-soft" },
  invoiced: { icon: Receipt, tone: "text-muted-foreground bg-secondary" },
  overdue: { icon: AlertTriangle, tone: "text-bad bg-bad-soft" },
  paid: { icon: CircleDollarSign, tone: "text-ok bg-ok-soft" },
}

export function EventIcon({ type }: { type: string }) {
  const e = EVENT[type] ?? EVENT.invoiced
  return (
    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", e.tone)}>
      <e.icon size={14} aria-hidden />
    </span>
  )
}

/** "Today, 17:00", "Yesterday", "3 days ago" or a date. */
export function formatWhen(at: string) {
  const d = new Date(at)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const day = new Date(d)
  day.setHours(0, 0, 0, 0)
  const diff = Math.round((today.getTime() - day.getTime()) / 86_400_000)
  const time = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
  if (diff === 0) return `Today, ${time}`
  if (diff === 1) return `Yesterday, ${time}`
  if (diff > 1 && diff < 7) return `${diff} days ago`
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
}

/** Latest events on the signed-in user's projects. */
export function ActivityFeed({ limit = 8, title = "Recent activity" }: { limit?: number; title?: string }) {
  const { user } = useAuth()
  const [items, setItems] = useState<ActivityItem[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch(`/api/activity?limit=${limit}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setItems)
      .catch(() => setError(true))
  }, [limit])

  return (
    <section className="rounded-lg border border-border bg-card p-4 md:p-5" aria-label={title}>
      <h2 className="mb-4 text-base font-semibold text-foreground">{title}</h2>
      {error ? (
        <p className="text-sm text-muted-foreground">Couldn&apos;t load recent activity.</p>
      ) : !items ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 size={16} className="animate-spin" aria-hidden /> Loading…
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing has happened on your projects yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((e) => (
            <li key={e.id} className="flex gap-3">
              <EventIcon type={e.type} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-foreground">{e.detail}</p>
                <p className="truncate text-xs text-muted-foreground">
                  <Link href={`/dashboard/${user?.role}/projects/${e.projectid}`} className="font-medium hover:text-primary hover:underline">
                    {e.project}
                  </Link>
                  {user?.role !== "client" && ` · ${e.client}`} · {formatWhen(e.at)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
