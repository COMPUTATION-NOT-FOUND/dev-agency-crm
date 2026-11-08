import { executeQuery } from "@/lib/oracle"
import { currentUser } from "@/lib/access"
import { NextRequest, NextResponse } from "next/server"
import oracledb from "oracledb"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(req)
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 })

  const invoiceId = Number((await params).id)
  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    return NextResponse.json({ error: "Invoice ID is required" }, { status: 400 })
  }

  try {
    // A client may only pay their own company's invoices.
    if (user.role !== "admin") {
      const owner = await executeQuery<Array<{ n: number }>>(
        `SELECT COUNT(*) AS n FROM invoices i JOIN clients c ON c.client_id = i.client_id
          WHERE i.invoice_id = :id AND c.user_id = :u`,
        { id: invoiceId, u: Number(user.id) },
      )
      if (user.role !== "client" || Number(owner?.[0]?.n ?? 0) === 0) {
        return NextResponse.json({ error: "You can only pay your own invoices." }, { status: 403 })
      }
    }

    const result = await executeQuery<{ p_success: number }>(`BEGIN mark_invoice_paid(:p_invoice_id, :p_success); END;`, {
      p_invoice_id: invoiceId,
      p_success: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    })

    if (result?.p_success === 1) {
      return NextResponse.json({ message: "Invoice paid" })
    }
    return NextResponse.json({ error: "This invoice is already paid or cancelled." }, { status: 409 })
  } catch (error) {
    console.error("Error marking invoice paid:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
