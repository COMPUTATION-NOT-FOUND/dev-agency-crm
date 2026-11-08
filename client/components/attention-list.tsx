import Link from "next/link"
import { AlertTriangle, CheckCircle2, ChevronRight, Clock, Info } from "lucide-react"
import { cn } from "@/lib/utils"

export interface AttentionItem {
  key: string
  /** bad = late or blocked, stale = due soon, info = waiting on you */
  tone: "bad" | "stale" | "info"
  title: string
  detail?: string
  href: string
  action: string
}

const TONE = {
  bad: { icon: AlertTriangle, cls: "text-bad bg-bad-soft", word: "Late" },
  stale: { icon: Clock, cls: "text-stale bg-stale-soft", word: "Soon" },
  info: { icon: Info, cls: "text-info bg-info-soft", word: "Waiting" },
}
const RANK = { bad: 0, stale: 1, info: 2 }

/** "Needs you" list: the most urgent first, each row one tap to the place it gets fixed. */
export function AttentionList({
  items,
  title = "Needs you",
  allClear = "Nothing needs you right now.",
  max = 6,
}: {
  items: AttentionItem[]
  title?: string
  allClear?: string
  max?: number
}) {
  const sorted = [...items].sort((a, b) => RANK[a.tone] - RANK[b.tone])
  const shown = sorted.slice(0, max)
  return (
    <section className="rounded-lg border border-border bg-card p-4 md:p-5" aria-label={title}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {items.length > 0 && <span className="text-sm text-muted-foreground">{items.length}</span>}
      </div>
      {items.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-ok">
          <CheckCircle2 size={16} aria-hidden /> {allClear}
        </p>
      ) : (
        <ul className="-mx-2">
          {shown.map((it) => {
            const t = TONE[it.tone]
            return (
              <li key={it.key}>
                <Link
                  href={it.href}
                  className="group flex min-h-11 items-center gap-3 rounded-md px-2 py-2 hover:bg-secondary focus-visible:bg-secondary"
                >
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", t.cls)}>
                    <t.icon size={14} aria-hidden />
                    <span className="sr-only">{t.word}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{it.title}</span>
                    {it.detail && (
                      <span className={cn("block truncate text-xs", it.tone === "bad" ? "text-bad" : "text-muted-foreground")}>
                        {it.detail}
                      </span>
                    )}
                  </span>
                  <span className="hidden shrink-0 text-sm font-medium text-primary sm:inline">{it.action}</span>
                  <ChevronRight size={16} className="shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      {items.length > max && <p className="mt-2 text-xs text-muted-foreground">And {items.length - max} more.</p>}
    </section>
  )
}

/** Whole days from today until `day` (negative when it has passed). */
export function daysUntil(day: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((new Date(`${day.slice(0, 10)}T00:00:00`).getTime() - today.getTime()) / 86_400_000)
}

export function dueWords(day: string) {
  const n = daysUntil(day)
  if (n < 0) return `${-n} day${n === -1 ? "" : "s"} late`
  if (n === 0) return "due today"
  if (n === 1) return "due tomorrow"
  return `due in ${n} days`
}

export function greeting(name?: string) {
  const h = new Date().getHours()
  const part = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"
  return name ? `${part}, ${name.split(" ")[0]}` : part
}

export function todayLong() {
  return new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })
}
