"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useAuth, type UserRole } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const HOME: Record<UserRole, string> = {
  admin: "/dashboard/admin",
  pm: "/dashboard/pm",
  developer: "/dashboard/developer",
  client: "/dashboard/client",
}

const DEMO_PASSWORD = "demo1234"

// One account per role from the seed data, so a visitor can try each view.
const DEMO = [
  { email: "ayesha@lumenlabs.test", name: "Ayesha Siddiqui", role: "Admin", does: "Approves proposals, staffs projects, sees revenue" },
  { email: "omar@lumenlabs.test", name: "Omar Farooq", role: "Project manager", does: "Plans milestones, assigns tasks, runs meetings" },
  { email: "bilal@lumenlabs.test", name: "Bilal Ahmed", role: "Developer", does: "Picks up tasks and marks them done" },
  { email: "tariq@indusfreight.test", name: "Tariq Mehmood", role: "Client · Indus Freight", does: "Sends proposals, follows progress, pays invoices" },
]

/** Only follow ?next= when it points inside this user's part of the app. */
function nextPath(role: UserRole) {
  const next = new URLSearchParams(window.location.search).get("next")
  if (next && (next.startsWith(`/dashboard/${role}`) || next === "/dashboard/settings")) return next
  return HOME[role]
}

export default function SignInPage() {
  const { login, user, ready } = useAuth()
  const router = useRouter()
  const [mode, setMode] = useState<"signin" | "register">("signin")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [reg, setReg] = useState({ name: "", company: "", email: "", phone: "", password: "" })

  useEffect(() => {
    if (ready && user) router.replace(nextPath(user.role))
  }, [ready, user, router])

  const signIn = async (e: string, p: string, key: string) => {
    setBusy(key)
    setError("")
    const result = await login(e, p)
    if (result.ok) {
      router.replace(nextPath(result.user.role))
    } else {
      setError(result.error)
      setBusy(null)
    }
  }

  const register = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setBusy("register")
    setError("")
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reg),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "We couldn't create the account. Try again.")
        return
      }
      toast.success("Account created. Sign in to send your first proposal.")
      setEmail(reg.email)
      setPassword("")
      setMode("signin")
    } catch {
      setError("Can't reach the server. Check your connection and try again.")
    } finally {
      setBusy(null)
    }
  }

  const switchMode = (m: "signin" | "register") => {
    setMode(m)
    setError("")
  }

  if (!ready || user) {
    return (
      <div className="grid min-h-screen place-items-center text-muted-foreground" role="status">
        <Loader2 className="animate-spin" aria-label="Loading" />
      </div>
    )
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_minmax(0,520px)]">
      {/* What this is */}
      <section className="hidden flex-col justify-between border-r border-border bg-sidebar p-12 lg:flex">
        <div className="flex items-center gap-2 font-semibold">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-sm font-bold text-primary-foreground">L</span>
          Lumen Labs
        </div>
        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-semibold leading-tight text-foreground">
            From a client&apos;s proposal to a paid invoice, in one place.
          </h1>
          <ol className="space-y-3 text-sm text-muted-foreground">
            {[
              "A client sends a proposal",
              "An admin approves it and assigns a project manager",
              "The PM plans milestones and the team works through tasks",
              "The finished project raises an invoice the client pays",
            ].map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-border bg-card text-xs font-semibold tabular-nums text-foreground">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
        <p className="text-xs text-muted-foreground">A demo CRM for a small software house. All people and companies are made up.</p>
      </section>

      {/* Form */}
      <section className="flex flex-col justify-center px-4 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm space-y-8">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold text-foreground">{mode === "signin" ? "Sign in" : "Create a client account"}</h2>
            <p className="text-sm text-muted-foreground">
              {mode === "signin" ? "Use your work email, or try a demo account below." : "For companies that want to send us a proposal."}
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-md border border-bad/30 bg-bad-soft px-3 py-2 text-sm text-bad">
              {error}
            </p>
          )}

          {mode === "signin" ? (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                signIn(email, password, "form")
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="h-11 w-full" disabled={busy !== null}>
                {busy === "form" && <Loader2 className="animate-spin" size={18} aria-hidden />}
                Sign in
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                New client?{" "}
                <button type="button" className="font-medium text-primary hover:underline" onClick={() => switchMode("register")}>
                  Create an account
                </button>
              </p>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={register}>
              {(
                [
                  ["name", "Your name", "text", "name"],
                  ["company", "Company", "text", "organization"],
                  ["email", "Work email", "email", "email"],
                  ["phone", "Phone (optional)", "tel", "tel"],
                  ["password", "Password (8+ characters)", "password", "new-password"],
                ] as const
              ).map(([key, label, type, ac]) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`reg-${key}`}>{label}</Label>
                  <Input
                    id={`reg-${key}`}
                    type={type}
                    autoComplete={ac}
                    required={key !== "phone"}
                    minLength={key === "password" ? 8 : undefined}
                    value={reg[key]}
                    onChange={(e) => setReg((r) => ({ ...r, [key]: e.target.value }))}
                  />
                </div>
              ))}
              <Button type="submit" className="h-11 w-full" disabled={busy !== null}>
                {busy === "register" && <Loader2 className="animate-spin" size={18} aria-hidden />}
                Create account
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <button type="button" className="font-medium text-primary hover:underline" onClick={() => switchMode("signin")}>
                  Sign in
                </button>
              </p>
            </form>
          )}

          {mode === "signin" && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                Try a demo account
                <span className="h-px flex-1 bg-border" />
              </div>
              <ul className="space-y-2">
                {DEMO.map((d) => (
                  <li key={d.email}>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => signIn(d.email, DEMO_PASSWORD, d.email)}
                      className="flex min-h-14 w-full items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-left hover:border-primary/50 disabled:opacity-60"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-foreground">
                          {d.role} <span className="font-normal text-muted-foreground">· {d.name}</span>
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{d.does}</span>
                      </span>
                      {busy === d.email ? (
                        <Loader2 className="animate-spin text-muted-foreground" size={16} aria-hidden />
                      ) : (
                        <ArrowRight className="text-muted-foreground" size={16} aria-hidden />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                Every demo account uses the password <code className="rounded bg-secondary px-1">{DEMO_PASSWORD}</code>.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
