import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto"

// Хэш паролей учётных записей приложения. scrypt из node:crypto — без внешних зависимостей.
// Формат хранения: scrypt$<N>$<salt_hex>$<hash_hex>; параметры лежат в самой
// строке, поэтому старые хэши продолжат проверяться, если N позже поднимут.

const N = 16384 // ~16 МБ памяти на проверку при r=8
const R = 8
const P = 1
const KEYLEN = 64

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, KEYLEN, { N, r: R, p: P })
  return `scrypt$${N}$${salt.toString("hex")}$${hash.toString("hex")}`
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored) return false
  const parts = stored.split("$")
  if (parts.length !== 4 || parts[0] !== "scrypt") return false
  const n = Number(parts[1])
  if (!Number.isInteger(n) || n < 2) return false
  try {
    const salt = Buffer.from(parts[2], "hex")
    const expected = Buffer.from(parts[3], "hex")
    const actual = scryptSync(password, salt, expected.length, {
      N: n,
      r: R,
      p: P,
    })
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    )
  } catch {
    return false
  }
}

/** Требования к паролю. Возвращает текст ошибки или null, если пароль годится. */
export function validatePassword(password: string): string | null {
  if (typeof password !== "string" || password.length < 8) {
    return "Пароль короче 8 символов"
  }
  if (/^\d+$/.test(password)) {
    return "Пароль из одних цифр не годится"
  }
  return null
}
