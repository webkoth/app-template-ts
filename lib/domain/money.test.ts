import { describe, expect, it } from "vitest"
import { MAX_AMOUNT_MINOR, formatMoney, parseMoneyToMinor } from "./money"

// Неразрывные пробелы записаны escape-последовательностью намеренно.
// Внутри строки они неотличимы от обычных, и разница вылезала бы падением
// теста, которое чинят «на глаз» — заменой на обычный пробел. После такой
// починки число разъезжается по строкам при переносе: «1» в конце одной,
// «234,56 ₽» в начале следующей.
const NB = "\u00A0"

describe("formatMoney", () => {
  it("показывает копейки всегда", () => {
    expect(formatMoney(123456)).toBe(`1${NB}234,56${NB}₽`)
    expect(formatMoney(100)).toBe(`1,00${NB}₽`)
  })

  it("разделяет разряды неразрывным пробелом, а не обычным", () => {
    expect(formatMoney(123456)).not.toContain(" ")
  })

  it("показывает ноль", () => {
    expect(formatMoney(0)).toBe(`0,00${NB}₽`)
  })

  it("показывает отрицательные", () => {
    expect(formatMoney(-4550)).toBe(`-45,50${NB}₽`)
  })

  it("группирует разряды в больших суммах", () => {
    expect(formatMoney(123456789)).toBe(`1${NB}234${NB}567,89${NB}₽`)
  })

  it("группирует разряды и у отрицательных", () => {
    expect(formatMoney(-123456789)).toBe(`-1${NB}234${NB}567,89${NB}₽`)
  })

  // Модуль существует ради того, чтобы деньги не касались float. Без этой
  // проверки formatMoney(100.9) вернул бы «1,0.9000000000000057 ₽» — мусор
  // в таблице вместо ошибки в момент, когда его создали.
  it("отказывается форматировать нецелое, а не показывает мусор", () => {
    expect(() => formatMoney(12.5)).toThrow(/целые копейки/)
    expect(() => formatMoney(100.9)).toThrow(/целые копейки/)
    expect(() => formatMoney(NaN)).toThrow(/целые копейки/)
    expect(() => formatMoney(Infinity)).toThrow(/целые копейки/)
  })
})

describe("parseMoneyToMinor", () => {
  it("читает запятую и точку", () => {
    expect(parseMoneyToMinor("12,34")).toBe(1234)
    expect(parseMoneyToMinor("12.34")).toBe(1234)
  })

  it("читает целое", () => {
    expect(parseMoneyToMinor("500")).toBe(50000)
  })

  it("терпит и обычные, и неразрывные пробелы разрядов", () => {
    expect(parseMoneyToMinor("1 234,56")).toBe(123456)
    expect(parseMoneyToMinor(`1${NB}234,56`)).toBe(123456)
  })

  it("читает то, что вернул formatMoney, без знака валюты", () => {
    const shown = formatMoney(123456).replace(`${NB}₽`, "")
    expect(parseMoneyToMinor(shown)).toBe(123456)
  })

  it("дополняет одну цифру после разделителя до копеек", () => {
    expect(parseMoneyToMinor("12,3")).toBe(1230)
  })

  it("отказывается от мусора", () => {
    expect(parseMoneyToMinor("")).toBeNull()
    expect(parseMoneyToMinor("много")).toBeNull()
    expect(parseMoneyToMinor("12,345")).toBeNull()
  })

  it("не принимает ведущий плюс", () => {
    expect(parseMoneyToMinor("+12,34")).toBeNull()
  })

  it("не принимает несколько разделителей", () => {
    expect(parseMoneyToMinor("1.234,56")).toBeNull()
    expect(parseMoneyToMinor("12,34,56")).toBeNull()
  })

  // Разбор сам границу не проверяет — это дело того, кто пишет в базу.
  // Тест фиксирует, что предел не разъехался со значением int4.
  it("разбирает предельную для колонки Int сумму без потерь", () => {
    expect(parseMoneyToMinor("21474836,47")).toBe(MAX_AMOUNT_MINOR)
  })
})
