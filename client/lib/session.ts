// Signed session cookie. Uses Web Crypto so it works in route handlers and in proxy.ts.
export type SessionRole = "admin" | "pm" | "developer" | "client"

export interface SessionUser {
  id: string
  email: string
  name: string
  role: SessionRole
  company: string
}

export const SESSION_COOKIE = "crm_session"
export const SESSION_MAX_AGE = 60 * 60 * 8 // 8 hours

const encoder = new TextEncoder()

function secret(): string {
  const s = process.env.SESSION_SECRET
  if (s && s.length >= 16) return s
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set (16+ characters)")
  return "dev-only-session-secret-change-me"
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = ""
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(text: string): Uint8Array {
  const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function key(): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ])
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  const payload = toBase64Url(encoder.encode(JSON.stringify({ ...user, exp: Date.now() + SESSION_MAX_AGE * 1000 })))
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(), encoder.encode(payload)))
  return `${payload}.${toBase64Url(sig)}`
}

export async function readSessionToken(token: string | undefined | null): Promise<SessionUser | null> {
  if (!token) return null
  const [payload, sig] = token.split(".")
  if (!payload || !sig) return null
  try {
    const ok = await crypto.subtle.verify(
      "HMAC",
      await key(),
      fromBase64Url(sig) as BufferSource,
      encoder.encode(payload),
    )
    if (!ok) return null
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)))
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null
    const { exp: _exp, ...user } = data
    return user as SessionUser
  } catch {
    return null
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  }
}
