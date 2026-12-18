import { describe, expect, it } from "vitest"
import { parseEnv } from "./env-schema"

const valid = {
  DATABASE_URL: "postgresql://u@localhost:5432/apptemplate_dev",
  APP_ENV: "local",
  APP_AUTH_SECRET: "s".repeat(32),
  COOKIE_SECURE: "false",
}

describe("parseEnv", () => {
  it("принимает полный набор", () => {
    const env = parseEnv(valid)
    expect(env.APP_ENV).toBe("local")
    expect(env.COOKIE_SECURE).toBe(false)
  })

  it("по умолчанию считает окружение локальным", () => {
    const { APP_ENV: _drop, ...rest } = valid
    expect(parseEnv(rest).APP_ENV).toBe("local")
  })

  it("называет недостающую переменную в сообщении", () => {
    const { DATABASE_URL: _drop, ...rest } = valid
    expect(() => parseEnv(rest)).toThrow(/DATABASE_URL/)
  })

  it("не пропускает короткий секрет подписи", () => {
    expect(() => parseEnv({ ...valid, APP_AUTH_SECRET: "коротко" })).toThrow(
      /APP_AUTH_SECRET/
    )
  })

  it("на боевом контуре требует защищённую куку", () => {
    expect(() =>
      parseEnv({ ...valid, APP_ENV: "production", COOKIE_SECURE: "false" })
    ).toThrow(/COOKIE_SECURE/)
  })

  // Зеркало предыдущего теста. Без него перепутанный оператор в refine
  // прошёл бы: правило запрещало бы и корректную защищённую куку тоже.
  it("на боевом контуре пропускает защищённую куку", () => {
    const env = parseEnv({
      ...valid,
      APP_ENV: "production",
      COOKIE_SECURE: "true",
    })
    expect(env.COOKIE_SECURE).toBe(true)
  })

  it("без COOKIE_SECURE считает куку незащищённой", () => {
    const { COOKIE_SECURE: _drop, ...rest } = valid
    expect(parseEnv(rest).COOKIE_SECURE).toBe(false)
  })

  it("в production без пароля вход по умолчанию отключён", () => {
    const prod = { ...valid, APP_ENV: "production", COOKIE_SECURE: "true" }
    expect(parseEnv(prod).APP_BOOTSTRAP_PASSWORD).toBe("")
    expect(
      parseEnv({ ...prod, APP_BOOTSTRAP_PASSWORD: "" }).APP_BOOTSTRAP_PASSWORD
    ).toBe("")
    for (const password of ["admin", " ".repeat(16), "x".repeat(15)]) {
      expect(() =>
        parseEnv({ ...prod, APP_BOOTSTRAP_PASSWORD: password })
      ).toThrow(/APP_BOOTSTRAP_PASSWORD/)
    }
    expect(
      parseEnv({ ...prod, APP_BOOTSTRAP_PASSWORD: "x".repeat(16) })
        .APP_BOOTSTRAP_PASSWORD
    ).toHaveLength(16)
  })

  it("по умолчанию заводит учётку admin/admin", () => {
    const env = parseEnv(valid)
    expect(env.APP_BOOTSTRAP_LOGIN).toBe("admin")
    expect(env.APP_BOOTSTRAP_PASSWORD).toBe("admin")
  })

  it("не мешает задать свою пару", () => {
    const env = parseEnv({
      ...valid,
      APP_BOOTSTRAP_LOGIN: "chief",
      APP_BOOTSTRAP_PASSWORD: "своя-длинная-строка",
    })
    expect(env.APP_BOOTSTRAP_LOGIN).toBe("chief")
  })

  // Пустое значение — способ выключить bootstrap. Схема обязана его
  // пропускать: с проверкой на непустоту отказаться было бы нельзя.
  it("пропускает пустой логин как выключенный bootstrap", () => {
    expect(
      parseEnv({ ...valid, APP_BOOTSTRAP_LOGIN: "" }).APP_BOOTSTRAP_LOGIN
    ).toBe("")
  })

  it("отклоняет строку подключения, не похожую на postgresql", () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: "мойбоженька" })).toThrow(
      /DATABASE_URL/
    )
  })
})
