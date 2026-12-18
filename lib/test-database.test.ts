import { expect, it } from "vitest"
import { checkTestDatabase } from "../scripts/test-database.mjs"

const main = "postgresql://user@localhost:5432/demo"

it("останавливает тесты до записи в ту же базу", () => {
  for (const target of [
    main,
    "postgres://tester@127.0.0.1/demo?schema=public",
    "postgresql://[::1]/d%65mo",
  ]) {
    expect(() => checkTestDatabase(main, target)).toThrow(/DATABASE_URL_E2E/)
  }
})

it("пропускает отдельную тестовую базу", () => {
  expect(() => checkTestDatabase(main, main + "_e2e")).not.toThrow()
})
