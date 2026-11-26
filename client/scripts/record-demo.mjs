// Records the read-only demo data served when NEXT_PUBLIC_DEMO_MODE=1.
//
// Run against a local app backed by a freshly seeded Oracle database:
//   npm run db:setup && npm run dev
//   npm run demo:record                 # BASE_URL defaults to http://localhost:3000
//
// It signs in as each demo account, opens every page (and every project's detail page),
// and saves each /api GET response to demo/fixtures.json, keyed by role + path + query.
// Needs a local Chrome or Edge (set BROWSER_CHANNEL=msedge for Edge).
import { chromium } from "playwright-core"
import { writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "")
const OUT = fileURLToPath(new URL("../demo/fixtures.json", import.meta.url))
const PASSWORD = "demo1234"
const IGNORED_PARAMS = new Set(["t", "_"])

const ROLES = {
  admin: ["ayesha@lumenlabs.test", ["", "proposals", "projects", "clients", "invoices", "meetings", "reports", "team", "settings"]],
  pm: ["omar@lumenlabs.test", ["", "projects", "milestones", "meetings", "reports"]],
  developer: ["bilal@lumenlabs.test", ["", "tasks", "projects", "milestones", "meetings"]],
  client: ["tariq@indusfreight.test", ["", "proposals", "projects", "invoices", "meetings"]],
}

// Lists that pages only load when a dialog opens or an item is clicked.
const EXTRA = {
  admin: () => ["/api/admin/pms", "/api/developers", "/api/admin/meetings/projects", "/api/clients", "/api/team"],
  pm: (id) => [`/api/pm-meetings/projects?userId=${id}`, "/api/developers"],
  developer: () => [],
  client: () => [],
}

function key(role, url) {
  const u = new URL(url)
  const params = [...u.searchParams.entries()].filter(([k]) => !IGNORED_PARAMS.has(k)).sort(([a], [b]) => a.localeCompare(b))
  const q = new URLSearchParams(params).toString()
  return `${role}|${u.pathname}${q ? "?" + q : ""}`
}

const responses = {}
const users = []

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" })
try {
  for (const [role, [email, pages]] of Object.entries(ROLES)) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } })
    const page = await ctx.newPage()
    const pending = new Set()
    page.on("response", (r) => {
      const req = r.request()
      if (req.method() !== "GET" || !r.url().startsWith(BASE + "/api/") || r.url().includes("/api/auth/")) return
      const job = r
        .json()
        .then((body) => {
          responses[key(role, r.url())] = { status: r.status(), body }
        })
        .catch(() => {})
        .finally(() => pending.delete(job))
      pending.add(job)
    })
    const settle = async () => {
      await page.waitForLoadState("networkidle").catch(() => {})
      await Promise.all([...pending])
    }
    const get = (path) => page.evaluate((p) => fetch(p).then((r) => r.status), path)

    const login = await ctx.request.post(BASE + "/api/auth/login", { data: { email, password: PASSWORD } })
    if (!login.ok()) throw new Error(`Sign-in failed for ${email}: ${login.status()} ${await login.text()}`)
    const user = await login.json()
    users.push(user)

    const details = new Set()
    for (const p of pages) {
      await page.goto(`${BASE}/dashboard/${role}${p ? "/" + p : ""}`, { waitUntil: "networkidle", timeout: 90000 })
      await settle()
      for (const href of await page.locator(`a[href^="/dashboard/${role}/projects/"]`).evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
        details.add(href)
      }
    }
    await page.goto(`${BASE}/dashboard/settings`, { waitUntil: "networkidle" })
    for (const href of details) {
      await page.goto(BASE + href, { waitUntil: "networkidle", timeout: 90000 })
      await settle()
    }

    // Subtasks load when a milestone is opened; project developer lists when a meeting is planned.
    for (const path of EXTRA[role](user.id)) await get(path)
    await settle()
    const milestoneIds = new Set()
    const projectIds = new Set()
    for (const [k, v] of Object.entries(responses)) {
      if (!k.startsWith(role + "|") || !Array.isArray(v.body)) continue
      if (/milestones/.test(k)) v.body.forEach((m) => m && m.id != null && milestoneIds.add(m.id))
      if (/\|\/api\/(pm|developer|client)-projects/.test(k)) v.body.forEach((p) => p && p.id != null && projectIds.add(p.id))
    }
    for (const id of milestoneIds) await get(`/api/subtasks?parentTaskId=${id}`)
    if (role === "pm") for (const id of projectIds) await get(`/api/pm-meetings/developers?projectId=${id}`)
    await settle()

    const count = Object.keys(responses).filter((k) => k.startsWith(role + "|")).length
    console.log(`${role}: ${email}, ${details.size} project pages, ${count} responses`)
    await ctx.close()
  }
} finally {
  await browser.close()
}

const sorted = Object.fromEntries(Object.entries(responses).sort(([a], [b]) => a.localeCompare(b)))
writeFileSync(OUT, JSON.stringify({ recordedAt: new Date().toISOString(), users, responses: sorted }, null, 1) + "\n")
console.log(`Saved ${Object.keys(sorted).length} responses to demo/fixtures.json`)
