import { NextRequest, NextResponse } from "next/server"
import { readSessionToken, SESSION_COOKIE, type SessionRole } from "@/lib/session"

const ROLES: SessionRole[] = ["admin", "pm", "developer", "client"]
// Only an admin may create accounts.
const ADMIN_ONLY_API = ["/api/clients/create", "/api/team/create"]

function roleFromPath(segment: string | undefined): SessionRole | null {
  if (!segment) return null
  const prefix = segment.split("-")[0]
  return (ROLES as string[]).includes(prefix) ? (prefix as SessionRole) : null
}

function deny(req: NextRequest, status: 401 | 403, message: string) {
  if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: message }, { status })
  const url = req.nextUrl.clone()
  url.pathname = "/"
  url.search = status === 401 ? `?next=${encodeURIComponent(req.nextUrl.pathname)}` : ""
  return NextResponse.redirect(url)
}

export async function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl
  if (pathname.startsWith("/api/auth/")) return NextResponse.next()

  const user = await readSessionToken(req.cookies.get(SESSION_COOKIE)?.value)
  if (!user) return deny(req, 401, "Sign in first.")

  if (pathname.startsWith("/dashboard")) {
    const role = roleFromPath(pathname.split("/")[2])
    if (role && role !== user.role) {
      const url = req.nextUrl.clone()
      url.pathname = `/dashboard/${user.role}`
      url.search = ""
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  // API: admins can read everything; everyone else only their own role's routes and their own data.
  if (user.role === "admin") return NextResponse.next()
  if (ADMIN_ONLY_API.some((p) => pathname.startsWith(p))) return deny(req, 403, "Only an admin can do that.")
  const apiRole = roleFromPath(pathname.split("/")[2])
  if (apiRole && apiRole !== user.role) return deny(req, 403, "Your role can't open this.")
  const asked = searchParams.get("userId")
  if (asked && asked !== user.id) return deny(req, 403, "You can only see your own records.")
  return NextResponse.next()
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
}
