"use client"

import type React from "react"
import { createContext, useCallback, useContext, useEffect, useState } from "react"

export type UserRole = "admin" | "pm" | "developer" | "client"

export interface User {
  id: string
  email: string
  name: string
  role: UserRole
  company?: string
}

interface AuthContextType {
  user: User | null
  isLoggedIn: boolean
  /** False until the session cookie has been checked once. */
  ready: boolean
  login: (email: string, password: string) => Promise<{ ok: true; user: User } | { ok: false; error: string }>
  logout: () => Promise<void>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((u) => {
        if (!cancelled) setUser(u)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) return { ok: false as const, error: data.error || "Sign-in failed." }
      setUser(data)
      return { ok: true as const, user: data as User }
    } catch {
      return { ok: false as const, error: "Couldn't reach the server." }
    }
  }, [])

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {})
    setUser(null)
    window.location.href = "/"
  }, [])

  return (
    <AuthContext.Provider value={{ user, isLoggedIn: !!user, ready, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) throw new Error("useAuth must be used within AuthProvider")
  return context
}
