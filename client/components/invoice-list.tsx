"use client"

import Link from "next/link"
import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/status-badge"
import { money } from "@/components/page-header"

export interface InvoiceItem {
  id: number
  projectid?: number | null
  project: string
  client?: string
  amount: number
  issued: string
  due: string
  paid: string | null
  status: string
  daysoverdue?: number
}

const ORDER: Record<string, number> = { overdue: 0, pending: 1, paid: 2, cancelled: 3 }

export function sortInvoices<T extends InvoiceItem>(rows: T[]) {
  return [...rows].sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9) || b.due.localeCompare(a.due))
}

export function daysLate(inv: InvoiceItem) {
  if (inv.daysoverdue != null) return inv.daysoverdue
  const today = new Date().toISOString().slice(0, 10)
  return inv.status === "overdue" ? Math.max(0, Math.round((Date.parse(today) - Date.parse(inv.due)) / 86_400_000)) : 0
}

function day(d: string | null) {
  return d ? new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : ""
}

function dueText(inv: InvoiceItem) {
  if (inv.status === "paid") return `Paid ${day(inv.paid)}`
  if (inv.status === "cancelled") return "Cancelled"
  if (inv.status === "overdue") {
    const n = daysLate(inv)
    return `Was due ${day(inv.due)} · ${n} day${n === 1 ? "" : "s"} late`
  }
  return `Due ${day(inv.due)}`
}

/**
 * Invoices as rows, the ones needing money first.
 * `onPay` adds a button to unpaid rows; it should resolve once the payment is saved.
 */
export function InvoiceList({
  invoices,
  projectHref,
  showClient = false,
  payLabel = "Record payment",
  onPay,
  empty = "No invoices here.",
}: {
  invoices: InvoiceItem[]
  projectHref?: (id: number) => string
  showClient?: boolean
  payLabel?: string
  onPay?: (inv: InvoiceItem) => Promise<void>
  empty?: string
}) {
  const [busy, setBusy] = useState<number | null>(null)

  if (invoices.length === 0) {
    return <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{empty}</p>
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
      {sortInvoices(invoices).map((inv) => {
        const open = inv.status === "pending" || inv.status === "overdue"
        return (
          <li key={inv.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
            <div className="min-w-0 flex-1 basis-60">
              <p className="font-medium text-foreground">
                {projectHref && inv.projectid ? (
                  <Link href={projectHref(inv.projectid)} className="hover:text-primary hover:underline">
                    {inv.project}
                  </Link>
                ) : (
                  inv.project
                )}
              </p>
              <p className="text-sm text-muted-foreground">
                Invoice #{inv.id}
                {showClient && inv.client && ` · ${inv.client}`} · issued {day(inv.issued)}
              </p>
            </div>
            <div className="min-w-[9rem] text-right">
              <p className="text-lg font-semibold tabular-nums text-foreground">{money(inv.amount)}</p>
              <p className={`text-xs ${inv.status === "overdue" ? "font-medium text-bad" : "text-muted-foreground"}`}>{dueText(inv)}</p>
            </div>
            <div className="flex w-full items-center justify-end gap-3 sm:w-auto sm:min-w-[13rem]">
              <StatusBadge status={inv.status} />
              {open && onPay && (
                <Button
                  size="sm"
                  className="min-h-11 sm:min-h-9"
                  disabled={busy === inv.id}
                  onClick={async () => {
                    setBusy(inv.id)
                    try {
                      await onPay(inv)
                    } finally {
                      setBusy(null)
                    }
                  }}
                >
                  {busy === inv.id && <Loader2 size={14} className="mr-1 animate-spin" aria-hidden />}
                  {payLabel}
                </Button>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Shared pay call for both invoice pages. Returns true when the payment was saved. */
export async function payInvoice(id: number) {
  const res = await fetch(`/api/invoices/${id}/pay`, { method: "POST" })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, message: (data.error || data.message) as string | undefined }
}
