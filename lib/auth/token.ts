import { createHmac, timingSafeEqual } from "node:crypto"

export const AUTH_COOKIE = "apptemplate_session"
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 дней, секунды
/**
 * Аварийная сессия живёт час: отозвать её нечем — записи в БД у неё нет,
 * а часа с запасом хватает, чтобы завести настоящего админа.
 */
export const RESCUE_MAX_AGE = 60 * 60 // 1 час, секунды

/** Срок жизни сессии по её типу, секунды. */
export function sessionMaxAge(rescue: boolean): number {
  return rescue ? RESCUE_MAX_AGE : SESSION_MAX_AGE
}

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
  /** Вход был по аварийной учётке из env, а не по записи в БД. */
  rescue: boolean
  /** Время выдачи, мс. Сверяется с User.sessionsValidFrom при отзыве сессий. */
  issuedAt: number
}

/**
 * Роль в токен НЕ кладём: она читается из БД на каждом запросе, поэтому смена
 * роли и блокировка учётки действуют сразу, без перелогина. В токене только
 * логин и признак аварийного входа — его в БД проверить не по чему.
 */
export function createSessionToken(
  login: string,
  secret: string,
  rescue = false,
  now = Date.now()
): string {
  const data = base64url(
    JSON.stringify({ u: login, t: now, r: rescue ? 1 : 0 })
  )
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
    const rescue = json.r === 1
    if (now - json.t > sessionMaxAge(rescue) * 1000) return null
    return { login: json.u, rescue, issuedAt: json.t }
  } catch {
    return null
  }
}
