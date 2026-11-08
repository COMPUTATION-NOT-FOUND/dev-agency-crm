"use client"

import { Command } from "cmdk"
import { Briefcase, CornerDownLeft, LogOut, Search, Settings, Users } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { useAuth } from "@/lib/auth-context"
import { NAV } from "./nav"

interface Hit {
  id: string
  label: string
  hint?: string
  href: string
}

const PROJECT_SOURCE = {
  admin: "/api/projects",
  pm: "/api/pm-projects",
  developer: "/api/developer-projects",
  client: "/api/client-projects",
} as const

function pick(row: Record<string, unknown>, ...keys: string[]) {
  for (const k of keys) {
    const v = row[k] ?? row[k.toUpperCase()]
    if (v !== undefined && v !== null && v !== "") return String(v)
  }
  return ""
}

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [projects, setProjects] = useState<Hit[]>([])
  const [clients, setClients] = useState<Hit[]>([])
  const [loaded, setLoaded] = useState(false)

  // Load search data the first time the palette opens.
  useEffect(() => {
    if (!open || loaded || !user) return
    setLoaded(true)
    const q = user.role === "admin" ? "" : `?userId=${user.id}`
    fetch(PROJECT_SOURCE[user.role] + q)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Record<string, unknown>[]) =>
        setProjects(
          (Array.isArray(rows) ? rows : []).map((p) => {
            const id = pick(p, "id", "project_id")
            return {
              id,
              label: pick(p, "name", "project_name", "title") || `Project ${id}`,
              hint: pick(p, "client", "client_name", "company"),
              href: `/dashboard/${user.role}/projects/${id}`,
            }
          }),
        ),
      )
      .catch(() => {})
    if (user.role === "admin") {
      fetch("/api/clients")
        .then((r) => (r.ok ? r.json() : []))
        .then((rows: Record<string, unknown>[]) =>
          setClients(
            (Array.isArray(rows) ? rows : []).map((c) => ({
              id: pick(c, "id", "client_id"),
              label: pick(c, "company", "company_name"),
              hint: pick(c, "name", "contact"),
              href: `/dashboard/admin/clients?q=${encodeURIComponent(pick(c, "company", "company_name"))}`,
            })),
          ),
        )
        .catch(() => {})
    }
  }, [open, loaded, user])

  if (!user) return null

  const go = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }

  const itemClass =
    "flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
  const groupClass =
    "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground"

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-foreground/30" />
        <DialogPrimitive.Content className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
          <DialogPrimitive.Title className="sr-only">Search and go to</DialogPrimitive.Title>
          <Command label="Search and go to" loop>
            <div className="flex items-center gap-2 border-b border-border px-3">
              <Search size={18} className="text-muted-foreground" aria-hidden />
              <Command.Input
                autoFocus
                placeholder="Search pages, projects, clients…"
                className="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
              />
              <kbd className="hidden rounded border border-border px-1.5 text-xs text-muted-foreground sm:block">Esc</kbd>
            </div>
            <Command.List className="max-h-[60vh] overflow-y-auto p-2">
              <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches that.</Command.Empty>
              <Command.Group heading="Go to" className={groupClass}>
                {NAV[user.role].map((item) => (
                  <Command.Item key={item.href} value={`page ${item.label}`} onSelect={() => go(item.href)} className={itemClass}>
                    <item.icon size={16} aria-hidden className="text-muted-foreground" />
                    {item.label}
                  </Command.Item>
                ))}
                <Command.Item value="page settings profile password" onSelect={() => go("/dashboard/settings")} className={itemClass}>
                  <Settings size={16} aria-hidden className="text-muted-foreground" />
                  Settings
                </Command.Item>
              </Command.Group>
              {projects.length > 0 && (
                <Command.Group heading="Projects" className={groupClass}>
                  {projects.map((p) => (
                    <Command.Item key={p.id} value={`project ${p.label} ${p.hint} ${p.id}`} onSelect={() => go(p.href)} className={itemClass}>
                      <Briefcase size={16} aria-hidden className="text-muted-foreground" />
                      <span className="flex-1 truncate">{p.label}</span>
                      {p.hint && <span className="truncate text-xs text-muted-foreground">{p.hint}</span>}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {clients.length > 0 && (
                <Command.Group heading="Clients" className={groupClass}>
                  {clients.map((c) => (
                    <Command.Item key={c.id} value={`client ${c.label} ${c.hint}`} onSelect={() => go(c.href)} className={itemClass}>
                      <Users size={16} aria-hidden className="text-muted-foreground" />
                      <span className="flex-1 truncate">{c.label}</span>
                      {c.hint && <span className="truncate text-xs text-muted-foreground">{c.hint}</span>}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              <Command.Group heading="Account" className={groupClass}>
                <Command.Item value="sign out log out" onSelect={() => logout()} className={itemClass}>
                  <LogOut size={16} aria-hidden className="text-muted-foreground" />
                  Sign out
                </Command.Item>
              </Command.Group>
            </Command.List>
            <div className="flex items-center gap-1 border-t border-border px-3 py-2 text-xs text-muted-foreground">
              <CornerDownLeft size={12} aria-hidden /> to open · ↑↓ to move
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
