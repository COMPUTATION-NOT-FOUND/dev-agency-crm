"use client"

import { useEffect } from "react"
import { toast } from "sonner"
import { Info } from "lucide-react"
import { DEMO, DEMO_HEADER, DEMO_MSG } from "@/lib/demo-flag"
import { markDemoBlocked } from "@/lib/notify"

// Shows a slim banner and turns refused writes into one friendly toast.
export function DemoMode() {
  useEffect(() => {
    if (!DEMO) return
    const original = window.fetch
    window.fetch = async (...args) => {
      const res = await original(...args)
      if (res.headers.get(DEMO_HEADER) === "readonly") {
        markDemoBlocked()
        toast.info(DEMO_MSG, { id: "demo-readonly", duration: 6000 })
      }
      return res
    }
    return () => {
      window.fetch = original
    }
  }, [])

  if (!DEMO) return null
  return (
    <div className="flex items-center justify-center gap-2 bg-primary px-4 py-1.5 text-center text-xs font-medium text-primary-foreground">
      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>Live demo with sample data. You can look around every role; changes aren&apos;t saved.</span>
    </div>
  )
}
