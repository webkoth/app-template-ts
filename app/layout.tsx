import type { Metadata } from "next"
import { getSessionUser } from "@/lib/auth/session"
import { SiteNav } from "@/components/site-nav"
import { ThemeProvider } from "@/components/theme-provider"
import "./globals.css"

export const metadata: Metadata = {
  title: "apptemplate",
  description: "Внутреннее приложение",
}

/**
 * Сессия в лейауте нужна только для навигации, поэтому её сбой не должен
 * ронять страницу. При недоступной базе иначе не открылась бы и форма
 * входа: человек увидел бы экран ошибки вместо страницы, на которой можно
 * хотя бы прочитать, что происходит. Войти при упавшей базе всё равно
 * нельзя — но «форма не принимает пароль» и «приложение не открывается»
 * это разные аварии, и вторую диагностировать нечем.
 *
 * Проверку прав это не ослабляет: страницы зовут requireUser отдельно, и
 * там сбой обязан быть громким.
 */
async function navUser() {
  try {
    return await getSessionUser()
  } catch (e) {
    console.error("layout: сессию прочитать не удалось", e)
    return null
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await navUser()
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
