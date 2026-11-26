import { executeQuery } from "@/lib/oracle"
import { canSeeProject, currentUser } from "@/lib/access"
import { NextRequest, NextResponse } from "next/server"
import * as oracledb from "oracledb"

const REFUSED: Record<number, string> = {
  2: "Finish every milestone and task before completing the project.",
  3: "Only a project in delivery can be completed.",
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(req)
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 })

  const projectId = Number((await params).id)
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return NextResponse.json({ error: "Project ID is required" }, { status: 400 })
  }

  try {
    // Only the project's PM (or an admin) can close it and issue the invoice.
    if (user.role !== "admin" && !(user.role === "pm" && (await canSeeProject(user, projectId)))) {
      return NextResponse.json({ error: "Only this project's PM can complete it." }, { status: 403 })
    }

    const result = await executeQuery<{ p_success: number }>(
      `BEGIN complete_project(:p_proposal_id, :p_success); END;`,
      { p_proposal_id: projectId, p_success: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER } },
    )

    const code = Number(result?.p_success)
    if (code === 1) return NextResponse.json({ message: "Project completed and invoice generated" })
    if (REFUSED[code]) return NextResponse.json({ error: REFUSED[code] }, { status: 409 })
    return NextResponse.json({ error: "Failed to complete project" }, { status: 500 })
  } catch (error) {
    console.error("Error completing project:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
