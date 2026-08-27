import { describe, expect, it } from "vitest"
import { BY_LOGIN, createLimiter, type Limit } from "./rate-limit"

const T0 = 1_800_000_000_000
const SMALL: Limit = { max: 3, windowMs: 60_000, lockMs: 60_000 }

describe("rate limit", () => {
  it("до порога пускает", () => {
    const l = createLimiter(SMALL)
    expect(l.fail("a", T0)).toBe(false)
    expect(l.fail("a", T0 + 1)).toBe(false)
    expect(l.retryAfter("a", T0 + 2)).toBe(0)
  })

  it("на пороге блокирует и сообщает об этом один раз", () => {
    const l = createLimiter(SMALL)
    l.fail("a", T0)
    l.fail("a", T0 + 1)
    expect(l.fail("a", T0 + 2)).toBe(true)
    // Разблокировка отсчитывается от метки, после ухода которой счёт
    // падает ниже порога — здесь это самая первая (T0), а не последняя.
    expect(l.retryAfter("a", T0 + 2)).toBe(SMALL.lockMs - 2)
    // Следующая неудача о начале блокировки уже не сообщает.
    expect(l.fail("a", T0 + 3)).toBe(false)
  })

  it("растянутая серия не завышает остаток блокировки", () => {
    const l = createLimiter(SMALL)
    // Три неудачи по краям окна: первая уйдёт из окна раньше остальных.
    l.fail("a", T0)
    l.fail("a", T0 + 20_000)
    l.fail("a", T0 + 40_000)
    // Ждать до ухода ПЕРВОЙ метки, а не 60 секунд от последней.
    expect(l.retryAfter("a", T0 + 40_000)).toBe(SMALL.windowMs - 40_000)
    expect(l.retryAfter("a", T0 + SMALL.windowMs)).toBe(0)
  })

  it("попытка во время блокировки её не продлевает", () => {
    const l = createLimiter(SMALL)
    l.fail("a", T0)
    l.fail("a", T0 + 1)
    l.fail("a", T0 + 2)
    // Долбим всю блокировку напролёт.
    for (let t = T0 + 3; t < T0 + SMALL.lockMs; t += 1000) l.fail("a", t)
    expect(l.retryAfter("a", T0 + SMALL.lockMs + 1)).toBe(0)
  })

  it("успешный вход обнуляет счёт", () => {
    const l = createLimiter(SMALL)
    l.fail("a", T0)
    l.fail("a", T0 + 1)
    l.fail("a", T0 + 2)
    expect(l.retryAfter("a", T0 + 3)).toBeGreaterThan(0)
    l.reset("a")
    expect(l.retryAfter("a", T0 + 3)).toBe(0)
  })

  it("ключи не влияют друг на друга", () => {
    const l = createLimiter(SMALL)
    l.fail("a", T0)
    l.fail("a", T0 + 1)
    l.fail("a", T0 + 2)
    expect(l.retryAfter("b", T0 + 3)).toBe(0)
  })

  it("старые метки забываются, ключ уходит из памяти", () => {
    const l = createLimiter(SMALL)
    l.fail("a", T0)
    expect(l.size()).toBe(1)
    expect(l.retryAfter("a", T0 + SMALL.windowMs)).toBe(0)
    expect(l.size()).toBe(0)
  })

  it("боевые лимиты: логин строже адреса", () => {
    expect(BY_LOGIN.max).toBeLessThan(30)
    expect(BY_LOGIN.windowMs).toBe(15 * 60_000)
  })

  it("переполнение карты вычищает протухшие ключи", () => {
    const l = createLimiter(SMALL)
    for (let i = 0; i <= 10_000; i++) l.fail(`k${i}`, T0)
    expect(l.size()).toBe(10_001)
    // Новая неудача уже за окном — прочистка выносит всё протухшее.
    l.fail("свежий", T0 + SMALL.windowMs)
    expect(l.size()).toBe(1)
  })
})
