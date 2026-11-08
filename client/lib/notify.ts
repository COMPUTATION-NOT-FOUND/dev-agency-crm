import { toast } from "sonner"

// Replaces window.alert: errors stay until dismissed, confirmations fade on their own.
const ERROR_WORDS = /(fail|error|couldn|could not|cannot|can't|unable|invalid|please|must|not allowed|already|limit|exceed)/i

export function notify(message: unknown) {
  const text = String(message ?? "")
  if (ERROR_WORDS.test(text)) toast.error(text, { duration: 8000 })
  else toast.success(text)
}
