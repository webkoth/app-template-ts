// Деньги в проекте — всегда целые копейки. Float для денег запрещён:
// 0.1 + 0.2 в двоичной дроби не равно 0.3, и расхождение копится по строкам.

/**
 * Предел суммы, которую можно положить в колонку типа Int: PostgreSQL int4,
 * 2 147 483 647 копеек — примерно 21,47 млн ₽.
 *
 * Модуль сам ничего не отвергает по этой границе: разбор строки и правила
 * хранения — разные вещи, и функция разбора не должна знать про схему базы.
 * Константа живёт здесь, чтобы проверку не пришлось писать числом в каждом
 * server action, где её однажды напишут неправильно.
 */
export const MAX_AMOUNT_MINOR = 2_147_483_647

/** Показ суммы в копейках: 123456 → «1 234,56 ₽». */
export function formatMoney(amountMinor: number): string {
  const sign = amountMinor < 0 ? "-" : ""
  const abs = Math.abs(amountMinor)
  const rubles = Math.trunc(abs / 100)
  const kopecks = abs % 100
  // Неразрывный пробел, а не обычный: иначе «1» и «234,56 ₽» разъедутся
  // по разным строкам при переносе. Записан escape-последовательностью —
  // невидимый символ в исходнике однажды заменят на обычный, не заметив.
  const NB = "\u00A0"
  const grouped = rubles.toString().replace(/\B(?=(\d{3})+(?!\d))/g, NB)
  return `${sign}${grouped},${kopecks.toString().padStart(2, "0")}${NB}₽`
}

/**
 * Разбор пользовательского ввода в копейки. null — ввод не деньги;
 * вызывающий показывает ошибку формы, а не подставляет ноль.
 */
export function parseMoneyToMinor(input: string): number | null {
  // \s в JavaScript покрывает и неразрывный пробел, и узкий неразрывный —
  // отдельно их перечислять не нужно.
  const cleaned = input.replace(/\s/g, "").replace(",", ".")
  if (cleaned === "") return null
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned)
  if (!match) return null
  const [, sign, whole, frac = ""] = match
  const kopecks = Number(frac.padEnd(2, "0"))
  const value = Number(whole) * 100 + kopecks
  return sign === "-" ? -value : value
}
