import type { NextRequest } from "next/server"
import { executeQuery } from "@/lib/oracle"
import { readSessionToken, SESSION_COOKIE, type SessionUser } from "@/lib/session"

/** The signed-in user for an API request, or null. */
export function currentUser(req: NextRequest): Promise<SessionUser | null> {
  return readSessionToken(req.cookies.get(SESSION_COOKIE)?.value)
}

/**
 * Whether this user works on (or owns) the project: admins see every project,
 * PMs the ones they run, clients their own, developers the ones they have tasks on.
 */
export async function canSeeProject(user: SessionUser, proposalId: number): Promise<boolean> {
  if (user.role === "admin") return true
  const rows = await executeQuery<Array<{ n: number }>>(
    `SELECT COUNT(*) AS n
       FROM proposals p
       JOIN clients c ON c.client_id = p.client_id
      WHERE p.proposal_id = :pid
        AND (p.pm_user_id = :u
             OR c.user_id = :u
             OR EXISTS (SELECT 1 FROM tasks t WHERE t.proposal_id = p.proposal_id AND t.locked_by = :u))`,
    { pid: proposalId, u: Number(user.id) },
  )
  return Number(rows?.[0]?.n ?? 0) > 0
}
