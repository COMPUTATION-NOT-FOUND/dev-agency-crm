"use client"

import type React from "react"
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface ConfirmOptions {
  title?: string
  message: string
  confirmLabel?: string
  danger?: boolean
}

type Ask = (options: ConfirmOptions | string) => Promise<boolean>

const ConfirmContext = createContext<Ask | null>(null)
let globalAsk: Ask | null = null

/** Promise-based replacement for window.confirm, usable from any event handler. */
export function confirmAction(options: ConfirmOptions | string): Promise<boolean> {
  if (!globalAsk) return Promise.resolve(window.confirm(typeof options === "string" ? options : options.message))
  return globalAsk(options)
}

export function useConfirm(): Ask {
  return useContext(ConfirmContext) ?? confirmAction
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((v: boolean) => void) | null>(null)

  const ask = useCallback<Ask>((o) => {
    resolver.current?.(false)
    setOptions(typeof o === "string" ? { message: o } : o)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  useEffect(() => {
    globalAsk = ask
    return () => {
      globalAsk = null
    }
  }, [ask])

  const close = (value: boolean) => {
    resolver.current?.(value)
    resolver.current = null
    setOptions(null)
  }

  const danger = options?.danger ?? /delete|remove|deactivat|reject/i.test(options?.message ?? "")

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Dialog open={!!options} onOpenChange={(open) => !open && close(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{options?.title ?? "Please confirm"}</DialogTitle>
            <DialogDescription className="text-foreground/80">{options?.message}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button variant={danger ? "destructive" : "default"} onClick={() => close(true)} autoFocus>
              {options?.confirmLabel ?? "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ConfirmContext.Provider>
  )
}
