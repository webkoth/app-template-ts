import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { readBuildInfo } from "./build-info"

let dir: string
const at = (name: string) => join(dir, name)

const read = (name: string) => () => readFileSync(at(name), "utf8")

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "build-info-"))
  writeFileSync(
    at("full.json"),
    JSON.stringify({ commit: "abc1234", builtAt: "2026-08-27T09:30:44.594Z" })
  )
  writeFileSync(at("empty.json"), "{}")
  writeFileSync(at("garbage.json"), "это не json {{{")
})

afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe("readBuildInfo", () => {
  it("читает коммит и время сборки", () => {
    expect(readBuildInfo(read("full.json"))).toEqual({
      commit: "abc1234",
      builtAt: "2026-08-27T09:30:44.594Z",
    })
  })

  // Локально файла нет никогда: его пишет prebuild, а next dev не собирает.
  // Падение здесь уронило бы главную страницу на машине разработчика.
  it("без файла отдаёт заглушку, а не падает", () => {
    expect(readBuildInfo(read("нет-такого.json"))).toEqual({
      commit: "dev",
      builtAt: null,
    })
  })

  it("на битом файле отдаёт ту же заглушку", () => {
    expect(readBuildInfo(read("garbage.json"))).toEqual({
      commit: "dev",
      builtAt: null,
    })
  })

  // Файл есть и разобрался, но полей нет — это не «локально», а «сборка
  // была, а сведения потерялись». Отсюда unknown, а не dev.
  it("на пустом объекте отличает потерянные сведения от их отсутствия", () => {
    expect(readBuildInfo(read("empty.json"))).toEqual({
      commit: "unknown",
      builtAt: null,
    })
  })
})
