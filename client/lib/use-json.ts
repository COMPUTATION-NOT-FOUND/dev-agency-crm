"use client"

import { useEffect, useState } from "react"

/** Fetch JSON for a dashboard card. `url` null means "not ready yet". A 404/ORA no-data becomes `fallback`. */
export function useJson<T>(url: string | null, fallback: T) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    if (!url) return
    let live = true
    fetch(url)
      .then(async (res) => {
        const body = await res.json().catch(() => null)
        if (res.status === 404) return fallback
        if (!res.ok) throw new Error(body?.error || `Couldn't load ${url}`)
        return (body ?? fallback) as T
      })
      .then((d) => live && (setData(d), setError("")))
      .catch((e) => live && setError(e.message))
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])
  return { data, error, loading: !data && !error }
}
