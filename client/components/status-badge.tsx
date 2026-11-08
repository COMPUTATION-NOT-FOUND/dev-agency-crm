import { AlertTriangle, CheckCircle2, Circle, CircleDashed, Clock, FileText, PauseCircle, PlayCircle, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"

export type Tone = "ok" | "bad" | "stale" | "info" | "neutral"

export const TONE_CLASSES: Record<Tone, string> = {
  ok: "bg-ok-soft text-ok border-ok/30",
  bad: "bg-bad-soft text-bad border-bad/30",
  stale: "bg-stale-soft text-stale border-stale/30",
  info: "bg-info-soft text-info border-info/30",
  neutral: "bg-secondary text-muted-foreground border-border",
}

// Every status the database uses, mapped to a plain word, a tone and an icon.
const STATUSES: Record<string, { label: string; tone: Tone; icon: typeof Circle }> = {
  draft: { label: "Draft", tone: "neutral", icon: CircleDashed },
  submitted: { label: "Waiting for review", tone: "info", icon: FileText },
  in_progress: { label: "In progress", tone: "info", icon: PlayCircle },
  completed: { label: "Completed", tone: "ok", icon: CheckCircle2 },
  rejected: { label: "Rejected", tone: "bad", icon: XCircle },
  todo: { label: "To do", tone: "neutral", icon: Circle },
  done: { label: "Done", tone: "ok", icon: CheckCircle2 },
  scheduled: { label: "Scheduled", tone: "info", icon: Clock },
  ongoing: { label: "Happening now", tone: "ok", icon: PlayCircle },
  pending: { label: "Unpaid", tone: "stale", icon: Clock },
  paid: { label: "Paid", tone: "ok", icon: CheckCircle2 },
  overdue: { label: "Overdue", tone: "bad", icon: AlertTriangle },
  cancelled: { label: "Cancelled", tone: "neutral", icon: XCircle },
  active: { label: "Active", tone: "ok", icon: CheckCircle2 },
  inactive: { label: "Inactive", tone: "neutral", icon: PauseCircle },
  late: { label: "Late", tone: "bad", icon: AlertTriangle },
  due_soon: { label: "Due soon", tone: "stale", icon: Clock },
  on_track: { label: "On track", tone: "ok", icon: CheckCircle2 },
}

export function statusInfo(status: string | null | undefined) {
  const key = String(status ?? "").trim().toLowerCase().replace(/\s+/g, "_")
  return (
    STATUSES[key] ?? {
      label: key ? key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : "Unknown",
      tone: "neutral" as Tone,
      icon: Circle,
    }
  )
}

/** Status is always an icon plus a word, never colour alone. */
export function StatusBadge({
  status,
  label,
  tone,
  className,
}: {
  status?: string | null
  label?: string
  tone?: Tone
  className?: string
}) {
  const info = statusInfo(status)
  const Icon = info.icon
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium",
        TONE_CLASSES[tone ?? info.tone],
        className,
      )}
    >
      <Icon size={12} aria-hidden />
      {label ?? info.label}
    </span>
  )
}
