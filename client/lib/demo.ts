// Demo mode: the site runs with no database. GET requests are answered from responses
// recorded against a real Oracle instance (scripts/record-demo.mjs); writes are refused.
import fixtures from "@/demo/fixtures.json"
import type { SessionUser } from "@/lib/session"

export { DEMO, DEMO_MSG, DEMO_HEADER } from "@/lib/demo-flag"

type Fixture = { status: number; body: unknown }
const data = fixtures as unknown as { users: SessionUser[]; responses: Record<string, Fixture> }

// Query params that only bust caches and must not change the lookup key.
const IGNORED_PARAMS = new Set(["t", "_"])

export function fixtureKey(role: string, pathname: string, search: URLSearchParams): string {
  const params = [...search.entries()].filter(([k]) => !IGNORED_PARAMS.has(k)).sort(([a], [b]) => a.localeCompare(b))
  const query = new URLSearchParams(params).toString()
  return `${role}|${pathname}${query ? "?" + query : ""}`
}

export function findFixture(key: string): Fixture | undefined {
  return data.responses[key]
}

export function demoUser(email: string): SessionUser | undefined {
  const e = String(email).trim().toLowerCase()
  return data.users.find((u) => u.email === e)
}
