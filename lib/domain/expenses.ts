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

/**
 * Доли осмысленны, пока суммы одного знака. На возвратах доля перестаёт
 * быть долей: при тратах 10 000 и возврате 3 000 итог 7 000, и категория
 * трат получает 143%, а категория возврата — минус 43%. Полный возврат даёт
 * итог ноль, и функция вернёт пустой список.
 *
 * Здесь это не проверяется намеренно: суммы приходят из server action, где
 * отрицательные и нулевые уже отклонены с сообщением формы. Появятся
 * возвраты как отдельная сущность — считать их долю придётся иначе, и
 * решать это надо будет там, а не подпирать здесь.
 */
export interface ExpenseRow {
  amountMinor: number
  category: string
}

export interface CategoryTotal {
  category: string
  amountMinor: number
  /**
   * Доля от общей суммы, 0…1. **Не округляется.**
   *
   * Округление — решение о показе, а не о расчёте, и в домене ему не место.
   * Округляя здесь, мы получали бы доли, которые в сумме дают не единицу:
   * три равные категории превращались бы в 33% + 33% + 33% = 99%, а восемь —
   * в 104%. Экран округляет одно число в момент показа, и никто не
   * складывает проценты глазами; домен, округливший заранее, врал бы всем
   * своим потребителям сразу, включая будущие отчёты и выгрузки.
   */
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
      share: amountMinor / all,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor)
}
