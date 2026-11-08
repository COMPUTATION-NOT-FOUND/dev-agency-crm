import { NextRequest, NextResponse } from "next/server"
import oracledb from "oracledb"
import { executeQuery } from "@/lib/oracle"
import { currentUser } from "@/lib/access"

/**
 * GET /api/client-invoices → the signed-in client's invoices.
 * An admin may pass ?userId= to see one client's invoices.
 */
export async function GET(req: NextRequest) {
  const user = await currentUser(req)
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 })

  let userId: number
  if (user.role === "client") userId = Number(user.id)
  else if (user.role === "admin" && req.nextUrl.searchParams.get("userId")) userId = Number(req.nextUrl.searchParams.get("userId"))
  else return NextResponse.json({ error: "Only clients have invoices." }, { status: 403 })

  try {
    const result = await executeQuery<{ invoices: unknown[] }>(`BEGIN get_client_invoices(:u, :invoices); END;`, {
      u: userId,
      invoices: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR },
    })
    return NextResponse.json(result?.invoices ?? [])
  } catch (error: any) {
    if (String(error?.message).includes("ORA-01403")) return NextResponse.json([])
    console.error("Error fetching client invoices:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
