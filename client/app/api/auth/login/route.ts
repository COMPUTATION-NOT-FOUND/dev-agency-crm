import { executeQuery } from "@/lib/oracle"
import { checkPassword } from "@/lib/password"
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions, type SessionRole } from "@/lib/session"
import { NextRequest, NextResponse } from "next/server"
import oracledb from "oracledb"
import { DEMO, demoUser } from "@/lib/demo"

const DEMO_PASSWORD = "demo1234"

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: "Enter your email and password." }, { status: 400 })
    }

    if (DEMO) {
      const user = demoUser(email)
      if (!user || password !== DEMO_PASSWORD) {
        return NextResponse.json({ error: "This is the demo site. Use one of the demo accounts below." }, { status: 401 })
      }
      const res = NextResponse.json(user)
      res.cookies.set(SESSION_COOKIE, await createSessionToken(user), sessionCookieOptions())
      return res
    }

    const result = await executeQuery<{
      p_user_id: number
      p_role: string
      p_name: string
      p_password_hash: string
      p_company: string
      p_found: number
    }>(
      `BEGIN get_user_login(:p_email, :p_user_id, :p_role, :p_name, :p_password_hash, :p_company, :p_found); END;`,
      {
        p_email: email,
        p_user_id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        p_role: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 20 },
        p_name: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 255 },
        p_password_hash: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 255 },
        p_company: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 255 },
        p_found: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
      },
    )

    if (!result || result.p_found !== 1 || !(await checkPassword(password, result.p_password_hash))) {
      return NextResponse.json({ error: "That email and password don't match an active account." }, { status: 401 })
    }

    const user = {
      id: String(result.p_user_id),
      email: String(email).trim().toLowerCase(),
      name: result.p_name,
      role: result.p_role as SessionRole,
      company: result.p_company,
    }
    const res = NextResponse.json(user)
    res.cookies.set(SESSION_COOKIE, await createSessionToken(user), sessionCookieOptions())
    return res
  } catch (error) {
    console.error("Error during login:", error)
    return NextResponse.json({ error: "Couldn't reach the database. Try again in a moment." }, { status: 500 })
  }
}
