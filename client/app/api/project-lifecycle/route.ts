import { NextRequest, NextResponse } from "next/server"
import oracledb from "oracledb"
import { executeQuery } from "@/lib/oracle"
import { canSeeProject, currentUser } from "@/lib/access"

export type LifecycleState = "done" | "current" | "upcoming" | "skipped" | "failed"

export interface LifecycleStep {
  step: number
  key: string
  label: string
  state: LifecycleState
  at: string | null
  detail: string | null
}

export interface ProjectEvent {
  id: number
  type: string
  detail: string | null
  at: string
}

/** GET /api/project-lifecycle?id=12 → where the project is, and its dated history. */
export async function GET(req: NextRequest) {
  const user = await currentUser(req)
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 })

  const id = Number(req.nextUrl.searchParams.get("id"))
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Project id is required" }, { status: 400 })

  try {
    if (!(await canSeeProject(user, id))) {
      return NextResponse.json({ error: "You're not on this project." }, { status: 403 })
    }
    const cursor = { dir: oracledb.BIND_OUT, type: oracledb.CURSOR }
    const [steps, events] = await Promise.all([
      executeQuery<{ steps: LifecycleStep[] }>(`BEGIN get_project_lifecycle(:id, :steps); END;`, { id, steps: cursor }),
      executeQuery<{ events: ProjectEvent[] }>(`BEGIN get_project_events(:id, :events); END;`, { id, events: cursor }),
    ])
    return NextResponse.json({ steps: steps?.steps ?? [], events: events?.events ?? [] })
  } catch (error: any) {
    if (String(error?.message).includes("ORA-01403")) {
      return NextResponse.json({ error: "No project with that id" }, { status: 404 })
    }
    console.error("Error loading project lifecycle:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
