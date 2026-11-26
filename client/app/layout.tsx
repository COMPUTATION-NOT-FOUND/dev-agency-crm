import type React from "react"
import type { Metadata, Viewport } from "next"
import { Public_Sans } from "next/font/google"
import { Toaster } from "sonner"
import "./globals.css"
import { AuthProvider } from "@/lib/auth-context"
import { ConfirmProvider } from "@/components/confirm-dialog"
import { DemoMode } from "@/components/demo-mode"

const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-public-sans", display: "swap" })

export const metadata: Metadata = {
  title: "Lumen Labs CRM",
  description: "Client, proposal and project tracking for a software house, from first pitch to paid invoice.",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4f7fb",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={publicSans.variable}>
      <body className="font-sans antialiased">
        <DemoMode />
        <AuthProvider>
          <ConfirmProvider>{children}</ConfirmProvider>
        </AuthProvider>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  )
}
