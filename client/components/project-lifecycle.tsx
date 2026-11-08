"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, Check, Loader2, Minus } from "lucide-react"
import { cn } from "@/lib/utils"
import type { LifecycleStep, ProjectEvent } from "@/app/api/project-lifecycle/route"
import { EventIcon, formatWhen } from "./activity-feed"

const STATE_WORD: Record<LifecycleStep["state"], string> = {
  done: "Done",
  current: "Now",
  upcoming: "Not yet",
  skipped: "Skipped",
  failed: "Needs attention",
}

function formatDay(day: string | null) {
  if (!day) return null
  return new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
}

function StepMarker({ state, n }: { state: LifecycleStep["state"]; n: number }) {
  const base = "grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold"
  if (state === "done") return <span className={cn(base, "border-ok bg-ok text-white")}><Check size={14} aria-hidden /></span>
  if (state === "failed") return <span className={cn(base, "border-bad bg-bad-soft text-bad")}><AlertTriangle size={14} aria-hidden /></span>
  if (state === "skipped") return <span className={cn(base, "border-border bg-secondary text-muted-foreground")}><Minus size={14} aria-hidden /></span>
  if (state === "current") return <span className={cn(base, "border-info bg-info-soft text-info")}>{n}</span>
  return <span className={cn(base, "border-border bg-card text-muted-foreground")}>{n}</span>
}

/**
 * Where a project is in proposal → approval → plan → build → sign-off → invoice → payment,
 * worked out by the get_project_lifecycle procedure, plus the dated history behind it.
 */
export function ProjectLifecycle({ projectId, refreshKey = 0 }: { projectId: string | number; refreshKey?: number }) {
  const [steps, setSteps] = useState<LifecycleStep[] | null>(null)
  const [events, setEvents] = useState<ProjectEvent[]>([])
  const [error, setError] = useState("")
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/project-lifecycle?id=${projectId}`)
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || "Couldn't load the project's progress.")
        return data
      })
      .then((data) => {
        if (cancelled) return
        setSteps(data.steps)
        setEvents(data.events)
        setError("")
      })
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [projectId, refreshKey])

  if (error) return <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">{error}</p>
  if (!steps) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground" role="status">
        <Loader2 size={16} className="animate-spin" aria-hidden /> Loading progress…
      </div>
    )
  }

  const current = steps.find((s) => s.state === "failed") ?? steps.find((s) => s.state === "current")
  const shown = showAll ? events : events.slice(0, 6)

  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" aria-label="Project progress">
      <div className="rounded-lg border border-border bg-card p-4 md:p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">Where this project is</h2>
          {current && (
            <p className={cn("text-sm font-medium", current.state === "failed" ? "text-bad" : "text-info")}>
              {current.state === "failed" ? "Needs attention: " : "Next: "}
              {current.label}
            </p>
          )}
        </div>
        <ol className="space-y-0">
          {steps.map((s, i) => (
            <li key={s.key} className="relative flex gap-3 pb-4 last:pb-0">
              {i < steps.length - 1 && (
                <span
                  aria-hidden
                  className={cn("absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5", s.state === "done" ? "bg-ok/50" : "bg-border")}
                />
              )}
              <StepMarker state={s.state} n={s.step} />
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p
                    className={cn(
                      "text-sm font-medium",
                      s.state === "upcoming" || s.state === "skipped" ? "text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {s.label}
                    <span className="sr-only"> ({STATE_WORD[s.state]})</span>
                  </p>
                  <span className="text-xs tabular-nums text-muted-foreground">{formatDay(s.at) ?? STATE_WORD[s.state]}</span>
                </div>
                {s.detail && (
                  <p className={cn("mt-0.5 text-sm", s.state === "failed" ? "text-bad" : "text-muted-foreground")}>{s.detail}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 md:p-5">
        <h2 className="mb-4 text-base font-semibold text-foreground">History</h2>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing has happened on this project yet.</p>
        ) : (
          <>
            <ul className="space-y-3">
              {shown.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <EventIcon type={e.type} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-foreground">{e.detail}</p>
                    <p className="text-xs text-muted-foreground">{formatWhen(e.at)}</p>
                  </div>
                </li>
              ))}
            </ul>
            {events.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAll((s) => !s)}
                className="mt-3 min-h-11 text-sm font-medium text-primary hover:underline"
              >
                {showAll ? "Show less" : `Show all ${events.length} events`}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}

