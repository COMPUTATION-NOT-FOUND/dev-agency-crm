import { NextRequest, NextResponse } from "next/server"
import oracledb from "oracledb"
import { executeQuery } from "@/lib/oracle"
import { currentUser } from "@/lib/access"

export interface InvoiceRow {
  id: number
  projectid: number | null
  project: string
  client: string
  amount: number
  issued: string
  due: string
  paid: string | null
  status: "pending" | "overdue" | "paid" | "cancelled"
  daysoverdue: number
}

/** GET /api/invoices → every invoice, overdue first (admin only). */
export async function GET(req: NextRequest) {
  const user = await currentUser(req)
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 })
  if (user.role !== "admin") return NextResponse.json({ error: "Only an admin can see all invoices." }, { status: 403 })

  try {
    const result = await executeQuery<{ invoices: InvoiceRow[] }>(`BEGIN get_all_invoices(:invoices); END;`, {
      invoices: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR },
    })
    return NextResponse.json(result?.invoices ?? [])
  } catch (error) {
    console.error("Error loading invoices:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
