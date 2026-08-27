import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { readBuildInfo } from "./build-info"

const PATH = "var/build-info.json"

// Файл пишет `scripts/build-info.mjs` в `prebuild` и он же лежит в .gitignore
// — здесь его состояние снаружи теста непредсказуемо. Тест запоминает, что
// было (если было), и восстанавливает после себя, а не просто удаляет: если
// снаружи файл уже существовал, стирать его без возврата — грубо.
let existedBefore: boolean
let original: string | null = null

beforeEach(() => {
  existedBefore = existsSync(PATH)
  original = existedBefore ? readFileSync(PATH, "utf8") : null
})

afterEach(() => {
  if (existedBefore && original !== null) {
    mkdirSync("var", { recursive: true })
    writeFileSync(PATH, original)
  } else {
    rmSync(PATH, { force: true })
  }
})

describe("readBuildInfo", () => {
  it("файла нет — заглушка для локальной разработки", () => {
    rmSync(PATH, { force: true })
    expect(readBuildInfo()).toEqual({ commit: "dev", builtAt: null })
  })

  it("файл есть, но это не JSON — та же заглушка, а не падение", () => {
    mkdirSync("var", { recursive: true })
    writeFileSync(PATH, "это не json")
    expect(readBuildInfo()).toEqual({ commit: "dev", builtAt: null })
  })

  it("валидный JSON без полей — недостающие поля подставляются", () => {
    mkdirSync("var", { recursive: true })
    writeFileSync(PATH, "{}")
    expect(readBuildInfo()).toEqual({ commit: "unknown", builtAt: null })
  })

  it("валидный JSON с полями — значения возвращаются как есть", () => {
    mkdirSync("var", { recursive: true })
    writeFileSync(
      PATH,
      JSON.stringify({ commit: "abc1234", builtAt: "2026-08-27T09:00:00.000Z" })
    )
    expect(readBuildInfo()).toEqual({
      commit: "abc1234",
      builtAt: "2026-08-27T09:00:00.000Z",
    })
  })
})
