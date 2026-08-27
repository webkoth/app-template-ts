import type { Metadata } from "next"
import { getSessionUser } from "@/lib/auth/session"
import { SiteNav } from "@/components/site-nav"
import { ThemeProvider } from "@/components/theme-provider"
import "./globals.css"

export const metadata: Metadata = {
  title: "apptemplate",
  description: "Внутреннее приложение",
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getSessionUser()
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="bg-background text-foreground antialiased">
        <ThemeProvider>
          {user ? <SiteNav user={user} /> : null}
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
