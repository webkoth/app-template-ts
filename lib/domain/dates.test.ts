import { describe, expect, it } from "vitest"
import {
  formatDate,
  formatDateTime,
  MOSCOW_TZ,
  toDateInputValue,
} from "./dates"

// 2026-08-26T21:30:00Z — это 27 августа 00:30 по Москве.
// Тест намеренно берёт момент, где московская дата отличается от UTC:
// на любом другом браузер и сервер совпали бы, и ошибка зоны прошла бы мимо.
const late = new Date("2026-08-26T21:30:00.000Z")

// 2025-12-31T21:30:00Z — это 1 января 2026 года 00:30 по Москве.
// Здесь переезжают разом день, месяц и год: ошибка в сборке даты по частям
// на любом другом моменте выглядела бы правильной.
const newYear = new Date("2025-12-31T21:30:00.000Z")

describe("formatDate", () => {
  it("показывает московскую дату, а не UTC", () => {
    expect(formatDate(late)).toBe("27.08.2026")
  })

  it("переводит год на границе Нового года по Москве", () => {
    expect(formatDate(newYear)).toBe("01.01.2026")
    expect(toDateInputValue(newYear)).toBe("2026-01-01")
  })
})

describe("formatDateTime", () => {
  it("показывает московские дату и время", () => {
    expect(formatDateTime(late)).toBe("27.08.2026, 00:30")
  })
})

describe("toDateInputValue", () => {
  it("отдаёт московскую дату для <input type=date>", () => {
    expect(toDateInputValue(late)).toBe("2026-08-27")
  })

  // <input type="date"> при неверном формате молча показывает пустое поле.
  // Тест ловит это здесь, а не в браузере через две задачи.
  it("отдаёт ровно тот формат, который принимает поле ввода", () => {
    expect(toDateInputValue(late)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(toDateInputValue(newYear)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe("MOSCOW_TZ", () => {
  it("названа зоной, а не смещением: смещение однажды меняли", () => {
    expect(MOSCOW_TZ).toBe("Europe/Moscow")
  })
})
