import { cookies } from "next/headers"
import { env } from "@/lib/env"
import { AUTH_COOKIE, createSessionToken, sessionMaxAge } from "./token"

/**
 * Единственное место, где выдаётся сессионная кука. Собрано в одну функцию
 * намеренно: флаг secure разъезжается между копиями и ломает вход молча.
 */
export async function setSessionCookie(
  login: string,
  secret: string,
  rescue = false
): Promise<void> {
  const store = await cookies()
  store.set(AUTH_COOKIE, createSessionToken(login, secret, rescue), {
    httpOnly: true,
    sameSite: "lax",
    // Флаг из env.COOKIE_SECURE: схема env требует его true на боевом
    // контуре (там HTTPS) и по умолчанию держит false локально, где его нет.
    secure: env.COOKIE_SECURE,
    path: "/",
    maxAge: sessionMaxAge(rescue),
  })
}

export async function clearSessionCookie(): Promise<void> {
  ;(await cookies()).delete(AUTH_COOKIE)
}
