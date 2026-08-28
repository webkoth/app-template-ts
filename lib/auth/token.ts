import { createHmac, timingSafeEqual } from "node:crypto"

export const AUTH_COOKIE = "apptemplate_session"
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 дней, секунды

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

function sign(payload: string, secret: string): string {
  return base64url(createHmac("sha256", secret).update(payload).digest())
}

export interface SessionClaims {
  login: string
  /** Время выдачи, мс. Сверяется с User.sessionsValidFrom при отзыве сессий. */
  issuedAt: number
}

/**
 * Роль в токен НЕ кладём: она читается из БД на каждом запросе, поэтому смена
 * роли и блокировка учётки действуют сразу, без перелогина. В токене только
 * логин и время выдачи.
 */
export function createSessionToken(
  login: string,
  secret: string,
  now = Date.now()
): string {
  const data = base64url(JSON.stringify({ u: login, t: now }))
  return `${data}.${sign(data, secret)}`
}

export function verifySessionToken(
  token: string | undefined,
  secret: string,
  now = Date.now()
): SessionClaims | null {
  if (!token || typeof token !== "string") return null
  const parts = token.split(".")
  if (parts.length !== 2) return null
  const [data, sig] = parts
  const expected = sign(data, secret)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const json = JSON.parse(
      Buffer.from(
        data.replace(/-/g, "+").replace(/_/g, "/"),
        "base64"
      ).toString()
    )
    if (!json || typeof json.t !== "number") return null
    if (typeof json.u !== "string") return null
    if (now - json.t > SESSION_MAX_AGE * 1000) return null
    return { login: json.u, issuedAt: json.t }
  } catch {
    return null
  }
}
