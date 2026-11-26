import { toast } from "sonner"

// Replaces window.alert: errors stay until dismissed, confirmations fade on their own.
const ERROR_WORDS = /(fail|error|couldn|could not|cannot|can't|unable|invalid|please|must|not allowed|already|limit|exceed)/i

// In demo mode a refused write already showed its own toast; skip the page's follow-up error.
let demoBlockedAt = 0
export function markDemoBlocked() {
  demoBlockedAt = Date.now()
}

export function notify(message: unknown) {
  const text = String(message ?? "")
  if (Date.now() - demoBlockedAt < 3000) return
  if (ERROR_WORDS.test(text)) toast.error(text, { duration: 8000 })
  else toast.success(text)
}
