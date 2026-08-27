"use server"

import { redirect } from "next/navigation"
import { clearSessionCookie } from "@/lib/auth/cookie"

// Временный минимум для задачи 9: site-nav.tsx уже импортирует logout.
// Полный файл — с login, ограничением попыток и bootstrap владельца —
// появится в задаче 10 и заменит этот собой; сигнатура logout совпадает
// с тем, что будет там, поэтому замена не требует правок в site-nav.tsx.
export async function logout(): Promise<void> {
  await clearSessionCookie()
  redirect("/login")
}
