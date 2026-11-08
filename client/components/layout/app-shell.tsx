"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type React from "react"
import { useEffect, useState } from "react"
import { Loader2, LogOut, Search, Settings } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { cn } from "@/lib/utils"
import { CommandPalette } from "./command-palette"
import { activeHref, NAV, ROLE_LABEL } from "./nav"

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("")
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
      <span className="grid size-8 place-items-center rounded-md bg-primary text-sm font-bold text-primary-foreground">L</span>
      Lumen Labs
    </Link>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useAuth()
  const path = usePathname()
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  if (!ready || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-muted-foreground" role="status">
        <span className="flex items-center gap-2">
          <Loader2 className="animate-spin" size={18} aria-hidden /> Loading your workspace…
        </span>
      </div>
    )
  }

  const items = NAV[user.role]
  const current = activeHref(items, path)
  const bottom = items.filter((i) => i.primary).slice(0, 5)

  return (
    <div className="min-h-screen bg-background desk:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-card focus:p-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar desk:flex">
        <div className="px-5 pb-3 pt-5">
          <Brand />
        </div>
        <div className="px-3 pb-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-10 w-full items-center gap-2 rounded-md border border-border bg-card px-3 text-sm text-muted-foreground hover:border-primary/40"
          >
            <Search size={16} aria-hidden />
            <span className="flex-1 text-left">Search…</span>
            <kbd className="rounded border border-border px-1 text-xs">Ctrl K</kbd>
          </button>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
          {items.map((item) => {
            const active = item.href === current
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium",
                  active ? "bg-accent text-accent-foreground" : "text-sidebar-foreground hover:bg-secondary",
                )}
              >
                <item.icon size={18} aria-hidden />
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {ROLE_LABEL[user.role]}
                {user.role === "client" && user.company ? ` · ${user.company}` : ""}
              </p>
            </div>
          </div>
          <div className="flex gap-1">
            <Link
              href="/dashboard/settings"
              className="flex h-9 flex-1 items-center justify-center gap-2 rounded-md text-sm text-muted-foreground hover:bg-secondary"
            >
              <Settings size={16} aria-hidden /> Settings
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="flex h-9 flex-1 items-center justify-center gap-2 rounded-md text-sm text-muted-foreground hover:bg-secondary"
            >
              <LogOut size={16} aria-hidden /> Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Phone top bar */}
      <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 desk:hidden">
        <Brand />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search"
            className="grid size-11 place-items-center rounded-md text-muted-foreground hover:bg-secondary"
          >
            <Search size={20} aria-hidden />
          </button>
          <Link
            href="/dashboard/settings"
            aria-label="Settings and account"
            className="grid size-11 place-items-center rounded-full"
          >
            <span className="grid size-8 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
              {initials(user.name)}
            </span>
          </Link>
        </div>
      </header>

      <main id="main" className="min-w-0 flex-1 pb-20 desk:pb-0">
        {children}
      </main>

      {/* Phone bottom bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card pb-[env(safe-area-inset-bottom)] desk:hidden"
      >
        {bottom.map((item) => {
          const active = item.href === current
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon size={20} aria-hidden />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  )
}
