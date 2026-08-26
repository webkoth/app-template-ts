import { describe, expect, it } from "vitest"
import { hashPassword, validatePassword, verifyPassword } from "./password"

describe("hashPassword/verifyPassword", () => {
  it("хэш проверяется своим паролем и не проверяется чужим", () => {
    const stored = hashPassword("правильный-пароль")
    expect(stored.startsWith("scrypt$16384$")).toBe(true)
    expect(verifyPassword("правильный-пароль", stored)).toBe(true)
    expect(verifyPassword("другой", stored)).toBe(false)
  })
  it("не падает на мусоре в хранилище", () => {
    expect(verifyPassword("x", "")).toBe(false)
    expect(verifyPassword("x", "bcrypt$что-то")).toBe(false)
    expect(verifyPassword("x", "scrypt$abc$zz$zz")).toBe(false)
  })
})

describe("validatePassword", () => {
  it("короткий и цифровой пароли отклоняются, нормальный проходит", () => {
    expect(validatePassword("1234567")).toBeTruthy()
    expect(validatePassword("12345678")).toBeTruthy()
    expect(validatePassword("проходной8")).toBeNull()
  })
})
