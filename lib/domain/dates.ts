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
const isoParts = new Intl.DateTimeFormat("en-CA", {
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
  const parts = isoParts.formatToParts(value)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}`
}
