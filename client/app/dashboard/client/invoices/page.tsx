"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, Loader2 } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { notify } from "@/lib/notify"
import { confirmAction } from "@/components/confirm-dialog"
import { PageHeader, Stat, money } from "@/components/page-header"
import { InvoiceList, daysLate, payInvoice, type InvoiceItem } from "@/components/invoice-list"

type ClientInvoice = Omit<InvoiceItem, "issued"> & { date: string }

export default function ClientInvoicesPage() {
  const { user, isLoggedIn } = useAuth()
  const router = useRouter()
  const [invoices, setInvoices] = useState<InvoiceItem[] | null>(null)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/client-invoices")
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Couldn't load your invoices.")
      setInvoices((data as ClientInvoice[]).map(({ date, ...i }) => ({ ...i, issued: date })))
      setError("")
    } catch (e: any) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    if (!isLoggedIn || user?.role !== "client") {
      router.push("/")
      return
    }
    load()
  }, [isLoggedIn, user?.role, router, load])

  const open = useMemo(() => (invoices ?? []).filter((i) => i.status === "pending" || i.status === "overdue"), [invoices])
  const overdue = open.filter((i) => i.status === "overdue")
  const owed = open.reduce((s, i) => s + Number(i.amount), 0)

  const pay = async (inv: InvoiceItem) => {
    const ok = await confirmAction({
      title: `Pay invoice #${inv.id}`,
      message: `Pay ${money(inv.amount)} for ${inv.project}? This demo records the payment straight away; no card is charged.`,
      confirmLabel: `Pay ${money(inv.amount)}`,
    })
    if (!ok) return
    const res = await payInvoice(inv.id)
    notify(res.ok ? `Thanks, invoice #${inv.id} is paid.` : res.message || "Couldn't take the payment.")
    if (res.ok) await load()
  }

  if (!isLoggedIn || user?.role !== "client") return null

  return (
    <div className="min-h-full">
      <PageHeader title="Invoices" subtitle="What you owe and what you've paid" />
      <div className="space-y-6 p-4 md:p-8">
        {error ? (
          <p className="text-sm text-bad">{error}</p>
        ) : !invoices ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 size={16} className="animate-spin" aria-hidden /> Loading invoices…
          </p>
        ) : (
          <>
            {overdue.length > 0 && (
              <div className="flex gap-3 rounded-lg border border-bad/30 bg-bad-soft p-4 text-sm text-bad" role="alert">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
                <p>
                  {overdue.length === 1
                    ? `Invoice #${overdue[0].id} is ${daysLate(overdue[0])} days late.`
                    : `${overdue.length} invoices are late.`}{" "}
                  Work on a project can pause while a payment is overdue.
                </p>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Stat
                label="You owe"
                value={money(owed)}
                hint={open.length ? `${open.length} unpaid invoice${open.length === 1 ? "" : "s"}` : "You're all paid up"}
                tone={overdue.length ? "bad" : undefined}
              />
              <Stat
                label="Paid so far"
                value={money(invoices.filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.amount), 0))}
                hint={`${invoices.filter((i) => i.status === "paid").length} invoices`}
              />
            </div>
            <InvoiceList
              invoices={invoices}
              payLabel="Pay now"
              onPay={pay}
              empty="You don't have any invoices yet. One is sent when a project is signed off."
            />
          </>
        )}
      </div>
    </div>
  )
}
