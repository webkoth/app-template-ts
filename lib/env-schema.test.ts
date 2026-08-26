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
})
