import { NextRequest, NextResponse } from "next/server"
import oracledb from "oracledb"
import { executeQuery } from "@/lib/oracle"
import { currentUser } from "@/lib/access"

export interface ActivityItem {
  id: number
  projectid: number
  project: string
  client: string
  type: string
  detail: string | null
  at: string
}

/** GET /api/activity?limit=10 → latest events on the signed-in user's projects (all projects for an admin). */
export async function GET(req: NextRequest) {
  const user = await currentUser(req)
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 })

  const limit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit")) || 15, 1), 100)
  try {
    const result = await executeQuery<{ events: ActivityItem[] }>(`BEGIN get_recent_events(:u, :lim, :events); END;`, {
      u: user.role === "admin" ? null : Number(user.id),
      lim: limit,
      events: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR },
    })
    return NextResponse.json(result?.events ?? [])
  } catch (error) {
    console.error("Error loading activity:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
