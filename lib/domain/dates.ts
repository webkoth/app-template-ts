// Зона, а не смещение: у Москвы смещение уже меняли, и +03:00 в коде
// однажды станет неправдой. Intl знает актуальные правила зоны.
export const MOSCOW_TZ = "Europe/Moscow"

const dateFmt = new Intl.DateTimeFormat("ru-RU", {
  timeZone: MOSCOW_TZ,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

const dateTimeFmt = new Intl.DateTimeFormat("ru-RU", {
  timeZone: MOSCOW_TZ,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

// Локаль здесь не важна: значение собирается из частей, а не из её вывода.
const isoFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: MOSCOW_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** «27.08.2026» по московскому времени. */
export function formatDate(value: Date): string {
  return dateFmt.format(value)
}

/** «27.08.2026, 00:30» по московскому времени. */
export function formatDateTime(value: Date): string {
  return dateTimeFmt.format(value)
}

/**
 * «2026-08-27» — значение для <input type="date">, тоже по Москве.
 *
 * Собирается из частей, а не из отформатированной строки. Приём «взять
 * локаль en-CA, она выдаёт ISO» держится на совпадении: формат локали —
 * не контракт, и однажды он поменяется. Цена ошибки тут выше обычной:
 * <input type="date"> при неверном формате не ругается, а молча показывает
 * пустое поле — искать причину будут в базе и в server action, а не здесь.
 */
export function toDateInputValue(value: Date): string {
  const parts = isoFmt.formatToParts(value)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}`
}

/**
 * Обратный разбор: «2026-08-27» из <input type="date"> → Date.
 * null — строка не дата; вызывающий показывает ошибку формы.
 *
 * Момент берётся в полдень UTC, а не в полночь. Дата из поля — это
 * московский день, и полночь по Москве в UTC уехала бы на предыдущие сутки.
 * Полдень отстоит от обеих границ на двенадцать часов, и сдвиг зоны на три
 * часа его через сутки не перебросит.
 *
 * Проверка обратным форматированием — не перестраховка: «2026-02-31»
 * движок не бракует, а молча превращает в 3 марта. Без сверки в базу легла
 * бы дата, которую никто не вводил, и заметить это было бы нечем.
 */
export function parseDateInputValue(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T12:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return null
  return toDateInputValue(date) === value ? date : null
}
