import { describe, expect, it } from "vitest"
import { CATEGORIES, isCategory, totalByCategory, total } from "./expenses"

const rows = [
  { amountMinor: 10000, category: "Софт" },
  { amountMinor: 2550, category: "Софт" },
  { amountMinor: 40000, category: "Оборудование" },
]

describe("totalByCategory", () => {
  it("складывает копейки внутри категории", () => {
    const result = totalByCategory(rows)
    expect(result.map((r) => [r.category, r.amountMinor])).toEqual([
      ["Оборудование", 40000],
      ["Софт", 12550],
    ])
    expect(result[0].share).toBeCloseTo(40000 / 52550, 10)
    expect(result[1].share).toBeCloseTo(12550 / 52550, 10)
  })

  // Домен округления не делает, поэтому доли складываются в единицу точно.
  // Если округление однажды переедет сюда, этот тест упадёт — и правильно:
  // на восьми категориях округлённые доли дают 104%.
  it("доли складываются в единицу", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      amountMinor: 100,
      category: `К${i}`,
    }))
    const sum = totalByCategory(many).reduce((acc, r) => acc + r.share, 0)
    expect(sum).toBeCloseTo(1, 10)
  })

  it("на одной записи отдаёт долю единицей", () => {
    expect(
      totalByCategory([{ amountMinor: 12345, category: "Софт" }])[0].share
    ).toBe(1)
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
