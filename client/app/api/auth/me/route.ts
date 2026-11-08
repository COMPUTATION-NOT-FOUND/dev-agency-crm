import { readSessionToken, SESSION_COOKIE } from "@/lib/session"
import { NextRequest, NextResponse } from "next/server"

export async function GET(req: NextRequest) {
  const user = await readSessionToken(req.cookies.get(SESSION_COOKIE)?.value)
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 })
  return NextResponse.json(user)
}
