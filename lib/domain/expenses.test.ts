import { describe, expect, it } from "vitest"
import { CATEGORIES, isCategory, totalByCategory, total } from "./expenses"

const rows = [
  { amountMinor: 10000, category: "Софт" },
  { amountMinor: 2550, category: "Софт" },
  { amountMinor: 40000, category: "Оборудование" },
]

describe("totalByCategory", () => {
  it("складывает копейки внутри категории", () => {
    expect(totalByCategory(rows)).toEqual([
      { category: "Оборудование", amountMinor: 40000, share: 0.76 },
      { category: "Софт", amountMinor: 12550, share: 0.24 },
    ])
  })

  it("сортирует по убыванию суммы, а не по алфавиту", () => {
    expect(totalByCategory(rows)[0].category).toBe("Оборудование")
  })

  it("на пустом списке отдаёт пустой список, а не делит на ноль", () => {
    expect(totalByCategory([])).toEqual([])
  })
})

describe("total", () => {
  it("складывает всё", () => {
    expect(total(rows)).toBe(52550)
  })

  it("на пустом списке — ноль", () => {
    expect(total([])).toBe(0)
  })
})

describe("isCategory", () => {
  it("узнаёт известную категорию", () => {
    expect(isCategory("Софт")).toBe(true)
  })

  it("не узнаёт чужую", () => {
    expect(isCategory("Прочее и разное")).toBe(false)
  })

  it("список категорий не пуст", () => {
    expect(CATEGORIES.length).toBeGreaterThan(0)
  })
})
