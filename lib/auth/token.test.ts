import { createHmac } from "node:crypto"
import { describe, expect, it } from "vitest"
import {
  SESSION_MAX_AGE,
  createSessionToken,
  verifySessionToken,
} from "./token"

const SECRET = "test-secret"

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

describe("session token", () => {
  it("валидный токен возвращает claims", () => {
    const issued = Date.now()
    const token = createSessionToken("minas", SECRET, issued)
    expect(verifySessionToken(token, SECRET)).toEqual({
      login: "minas",
      issuedAt: issued,
    })
  })
  it("просроченный токен отклоняется", () => {
    const issued = Date.now()
    const token = createSessionToken("minas", SECRET, issued)
    const later = issued + (SESSION_MAX_AGE + 1) * 1000
    expect(verifySessionToken(token, SECRET, later)).toBeNull()
  })
  it("токен жив в пределах срока", () => {
    const issued = Date.now()
    const token = createSessionToken("minas", SECRET, issued)
    const later = issued + (SESSION_MAX_AGE - 60) * 1000
    expect(verifySessionToken(token, SECRET, later)?.login).toBe("minas")
  })
  it("чужая подпись и мусор отклоняются", () => {
    const token = createSessionToken("minas", "другой-секрет")
    expect(verifySessionToken(token, SECRET)).toBeNull()
    expect(verifySessionToken(undefined, SECRET)).toBeNull()
    expect(verifySessionToken("а.б.в", SECRET)).toBeNull()
    expect(verifySessionToken("не-токен", SECRET)).toBeNull()
  })
  // Куки, выданные до удаления аварийного входа, несут лишнее поле r.
  // Разбор обязан их принимать: иначе выкатка разлогинила бы всех разом,
  // и выглядело бы это как сломанный вход, а не как выкатка.
  it("токен прежнего формата с лишним полем принимается", () => {
    const issued = Date.now()
    const data = base64url(JSON.stringify({ u: "minas", t: issued, r: 0 }))
    const token = `${data}.${base64url(
      createHmac("sha256", SECRET).update(data).digest()
    )}`
    expect(verifySessionToken(token, SECRET)).toEqual({
      login: "minas",
      issuedAt: issued,
    })
  })
})
