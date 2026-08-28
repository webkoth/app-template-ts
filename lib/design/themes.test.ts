import { describe, expect, it } from "vitest"
import { DEFAULT_THEME, THEMES } from "./themes"

const MODES = ["light", "dark"] as const
const RAMP_KEYS = [
  "background",
  "foreground",
  "card",
  "primary",
  "primaryForeground",
  "muted",
  "mutedForeground",
  "border",
  "ring",
] as const

describe("набор тем", () => {
  it("содержит пять тем с уникальными именами", () => {
    expect(THEMES).toHaveLength(5)
    const names = THEMES.map((t) => t.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it("тема по умолчанию — синяя и она есть в наборе", () => {
    expect(DEFAULT_THEME).toBe("blue")
    expect(THEMES.some((t) => t.name === DEFAULT_THEME)).toBe(true)
  })

  // Пропущенное значение обнаружилось бы как невидимая кнопка на чужом
  // контуре, а не при сборке: тип защищает от опечатки в ключе, но не от
  // темы, добавленной копипастой с половиной полей.
  it("каждая тема задаёт все девять значений в обоих режимах", () => {
    for (const theme of THEMES) {
      for (const mode of MODES) {
        for (const key of RAMP_KEYS) {
          expect(theme[mode][key], `${theme.name}.${mode}.${key}`).toMatch(/\S/)
        }
      }
      expect(theme.radius, `${theme.name}.radius`).toMatch(/rem$/)
      expect(theme.label, `${theme.name}.label`).toMatch(/\S/)
    }
  })
})
