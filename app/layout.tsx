import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { getSessionUser } from "@/lib/auth/session"
import { SiteNav } from "@/components/site-nav"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import "./globals.css"
import { Inter } from "next/font/google"
import { cn } from "@/lib/utils"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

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
    // Next сообщает управляющими исключениями: «маршрут обязан быть
    // динамическим», redirect, notFound. Широкий catch их съедает — и
    // страница молча становится статической, начиная отдавать одну и ту же
    // сессию всем. unstable_rethrow пропускает их дальше и оставляет нам
    // только настоящие сбои.
    unstable_rethrow(e)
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
    <html
      lang="ru"
      suppressHydrationWarning
      className={cn("font-sans", inter.variable)}
    >
      <body className="bg-background text-foreground antialiased">
        <ThemeProvider>
          {/*
            Tooltip (@base-ui/react) работает и без провайдера — контекст
            необязателен, useTooltipProviderContext возвращает undefined и
            компонент падает на дефолтную задержку. Но тогда у каждой
            подсказки на странице своя задержка открытия, и наведение с
            одной на другую ощущается как заново. TooltipProvider даёт общую
            группу на всё приложение: значение уже стоит один раз здесь, а
            не у каждого места использования Tooltip.
          */}
          <TooltipProvider>
            {user ? <SiteNav user={user} /> : null}
            {children}
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
