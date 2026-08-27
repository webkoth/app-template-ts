import { describe, expect, it } from "vitest"
import {
  RESCUE_MAX_AGE,
  SESSION_MAX_AGE,
  createSessionToken,
  verifySessionToken,
} from "./token"

const SECRET = "test-secret"

describe("session token", () => {
  it("валидный токен возвращает claims", () => {
    const issued = Date.now()
    const token = createSessionToken("minas", SECRET, false, issued)
    expect(verifySessionToken(token, SECRET)).toEqual({
      login: "minas",
      rescue: false,
      issuedAt: issued,
    })
  })
  it("rescue-флаг переживает round-trip", () => {
    const token = createSessionToken("admin", SECRET, true)
    expect(verifySessionToken(token, SECRET)?.rescue).toBe(true)
  })
  it("просроченный токен отклоняется", () => {
    const issued = Date.now()
    const token = createSessionToken("minas", SECRET, false, issued)
    const later = issued + (SESSION_MAX_AGE + 1) * 1000
    expect(verifySessionToken(token, SECRET, later)).toBeNull()
  })
  it("чужая подпись и мусор отклоняются", () => {
    const token = createSessionToken("minas", "другой-секрет")
    expect(verifySessionToken(token, SECRET)).toBeNull()
    expect(verifySessionToken(undefined, SECRET)).toBeNull()
    expect(verifySessionToken("а.б.в", SECRET)).toBeNull()
    expect(verifySessionToken("не-токен", SECRET)).toBeNull()
  })
  it("аварийный токен мёртв через час, обычный жив", () => {
    const issued = Date.now()
    const rescue = createSessionToken("admin", SECRET, true, issued)
    const normal = createSessionToken("minas", SECRET, false, issued)
    const later = issued + (RESCUE_MAX_AGE + 1) * 1000
    expect(verifySessionToken(rescue, SECRET, later)).toBeNull()
    expect(verifySessionToken(normal, SECRET, later)?.login).toBe("minas")
  })
  it("аварийный токен жив в пределах часа", () => {
    const issued = Date.now()
    const token = createSessionToken("admin", SECRET, true, issued)
    const later = issued + (RESCUE_MAX_AGE - 60) * 1000
    expect(verifySessionToken(token, SECRET, later)?.rescue).toBe(true)
  })
})
