// ОБРАЗЕЦ доменного модуля: чистые функции, без React, без Prisma, без I/O.
// Всё, что можно посчитать без базы, считается здесь и проверяется
// unit-тестами. Страница получает готовые числа.

export const CATEGORIES = [
  "Софт",
  "Оборудование",
  "Услуги",
  "Командировки",
] as const

export type Category = (typeof CATEGORIES)[number]

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value)
}

export interface ExpenseRow {
  amountMinor: number
  category: string
}

export interface CategoryTotal {
  category: string
  amountMinor: number
  /** Доля от общей суммы, 0…1, округлённая до сотых. */
  share: number
}

export function total(rows: ExpenseRow[]): number {
  return rows.reduce((sum, r) => sum + r.amountMinor, 0)
}

/** Суммы по категориям, по убыванию. Пустой вход — пустой выход. */
export function totalByCategory(rows: ExpenseRow[]): CategoryTotal[] {
  const all = total(rows)
  if (all === 0) return []

  const sums = new Map<string, number>()
  for (const r of rows) {
    sums.set(r.category, (sums.get(r.category) ?? 0) + r.amountMinor)
  }

  return [...sums.entries()]
    .map(([category, amountMinor]) => ({
      category,
      amountMinor,
      share: Math.round((amountMinor / all) * 100) / 100,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor)
}
