import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { END_MARKER, START_MARKER } from "./apply"
import { buildThemeCss } from "./css"
import { DEFAULT_THEME, findTheme } from "./themes"

/**
 * Ничто больше не проверяет, что закоммиченный app/globals.css — это
 * действительно вывод buildThemeCss, а не файл, в который кто-то дописал
 * токен руками. Без этого теста такая правка проходит любой прогон
 * незамеченной: она ломается только в момент следующего `npm run theme`,
 * который молча затирает ручной токен обратно на сгенерированный — и
 * где-то на чужом контуре кнопка вдруг становится невидимой, а причина
 * теряется за коммитами до неё.
 *
 * Заодно тест фиксирует сам факт: в репозитории лежит сгенерированный файл,
 * а не текст, который просто похож на генератор.
 */
const GLOBALS_PATH = path.resolve(import.meta.dirname, "../../app/globals.css")

function committedThemeBlock(css: string): string {
  const start = css.indexOf(START_MARKER)
  const end = css.indexOf(END_MARKER)
  if (start < 0 || end < 0 || end < start) {
    throw new Error(
      `В ${GLOBALS_PATH} не найдены маркеры темы — сверять с генератором нечего.`
    )
  }
  return css.slice(start + START_MARKER.length, end).trim()
}

describe("app/globals.css", () => {
  it("между маркерами лежит ровно то, что собирает buildThemeCss для темы по умолчанию", () => {
    const committed = committedThemeBlock(readFileSync(GLOBALS_PATH, "utf8"))
    const generated = buildThemeCss(findTheme(DEFAULT_THEME)!).trim()
    expect(committed).toBe(generated)
  })
})

describe("findTheme", () => {
  // На этом держится защита scripts/apply-theme.ts от неизвестного имени
  // темы: если findTheme вернёт что-то отличное от undefined на
  // несуществующем имени, скрипт проглотит опечатку вместо понятного отказа.
  it("на неизвестном имени возвращает undefined", () => {
    expect(findTheme("нет такой темы")).toBeUndefined()
  })
})
