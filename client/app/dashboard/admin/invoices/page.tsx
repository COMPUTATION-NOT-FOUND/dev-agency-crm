"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { notify } from "@/lib/notify"
import { confirmAction } from "@/components/confirm-dialog"
import { PageHeader, Stat, money } from "@/components/page-header"
import { InvoiceList, payInvoice, type InvoiceItem } from "@/components/invoice-list"
import { cn } from "@/lib/utils"
import type { InvoiceRow } from "@/app/api/invoices/route"

const FILTERS = [
  { key: "open", label: "Needs payment" },
  { key: "overdue", label: "Overdue" },
  { key: "paid", label: "Paid" },
  { key: "all", label: "All" },
] as const
type Filter = (typeof FILTERS)[number]["key"]

export default function AdminInvoicesPage() {
  const { user, isLoggedIn } = useAuth()
  const router = useRouter()
  const [invoices, setInvoices] = useState<InvoiceRow[] | null>(null)
  const [error, setError] = useState("")
  const [filter, setFilter] = useState<Filter>("open")

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/invoices")
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Couldn't load invoices.")
      setInvoices(data)
      setError("")
    } catch (e: any) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    if (!isLoggedIn || user?.role !== "admin") {
      router.push("/")
      return
    }
    load()
  }, [isLoggedIn, user?.role, router, load])

  const totals = useMemo(() => {
    const rows = invoices ?? []
    const sum = (f: (i: InvoiceRow) => boolean) => rows.filter(f).reduce((s, i) => s + Number(i.amount), 0)
    const year = String(new Date().getFullYear())
    return {
      overdue: sum((i) => i.status === "overdue"),
      overdueCount: rows.filter((i) => i.status === "overdue").length,
      unpaid: sum((i) => i.status === "pending"),
      unpaidCount: rows.filter((i) => i.status === "pending").length,
      paidYear: sum((i) => i.status === "paid" && (i.paid ?? "").startsWith(year)),
    }
  }, [invoices])

  const shown = (invoices ?? []).filter((i) =>
    filter === "all" ? true : filter === "open" ? i.status === "pending" || i.status === "overdue" : i.status === filter,
  )

  const recordPayment = async (inv: InvoiceItem) => {
    const ok = await confirmAction({
      title: "Record payment",
      message: `Mark invoice #${inv.id} for ${inv.project} (${money(inv.amount)}) as paid today?`,
      confirmLabel: "Mark as paid",
    })
    if (!ok) return
    const res = await payInvoice(inv.id)
    notify(res.ok ? `Invoice #${inv.id} marked as paid.` : res.message || "Couldn't record the payment.")
    if (res.ok) await load()
  }

  if (!isLoggedIn || user?.role !== "admin") return null

  return (
    <div className="min-h-full">
      <PageHeader title="Invoices" subtitle="Who owes what, with the late ones first" />
      <div className="space-y-6 p-4 md:p-8">
        {error ? (
          <p className="text-sm text-bad">{error}</p>
        ) : !invoices ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 size={16} className="animate-spin" aria-hidden /> Loading invoices…
          </p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat
                label="Overdue"
                value={money(totals.overdue)}
                hint={totals.overdueCount ? `${totals.overdueCount} invoice${totals.overdueCount === 1 ? "" : "s"} to chase` : "Nothing late"}
                tone={totals.overdueCount ? "bad" : undefined}
              />
              <Stat label="Not yet due" value={money(totals.unpaid)} hint={`${totals.unpaidCount} unpaid`} />
              <Stat label={`Paid in ${new Date().getFullYear()}`} value={money(totals.paidYear)} />
            </div>

            <div role="tablist" aria-label="Filter invoices" className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  role="tab"
                  aria-selected={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    "min-h-11 rounded-full border px-4 text-sm font-medium transition-colors sm:min-h-9",
                    filter === f.key
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <InvoiceList
              invoices={shown}
              showClient
              projectHref={(id) => `/dashboard/admin/projects/${id}`}
              onPay={recordPayment}
              empty={filter === "open" ? "Every invoice is paid." : "No invoices here."}
            />
          </>
        )}
      </div>
    </div>
  )
}
