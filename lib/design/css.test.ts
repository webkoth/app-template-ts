import { describe, expect, it } from "vitest"
import { buildThemeCss } from "./css"
import { THEMES, findTheme } from "./themes"

/**
 * Сорок имён из :root файла app/globals.css на момент внедрения тем.
 * Список записан здесь литералом намеренно: сверять сгенерированное с
 * самим генератором бессмысленно, проверка обязана держаться за то, чего
 * ждёт разметка.
 */
const ROOT_TOKENS = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--destructive",
  "--success",
  "--success-foreground",
  "--warning",
  "--warning-foreground",
  "--info",
  "--info-foreground",
  "--highlight",
  "--highlight-foreground",
  "--border",
  "--input",
  "--ring",
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
  "--radius",
  "--sidebar",
  "--sidebar-foreground",
  "--sidebar-primary",
  "--sidebar-primary-foreground",
  "--sidebar-accent",
  "--sidebar-accent-foreground",
  "--sidebar-border",
  "--sidebar-ring",
]

function block(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`)
  expect(start, `блок ${selector} не найден`).toBeGreaterThanOrEqual(0)
  return css.slice(start, css.indexOf("}", start))
}

describe("buildThemeCss", () => {
  const blue = findTheme("blue")!

  it("отдаёт оба блока", () => {
    const css = buildThemeCss(blue)
    expect(css).toContain(":root {")
    expect(css).toContain(".dark {")
  })

  it("в :root объявлены все сорок токенов", () => {
    const root = block(buildThemeCss(blue), ":root")
    for (const token of ROOT_TOKENS) {
      expect(root, token).toContain(`${token}:`)
    }
  })

  // Радиус от режима не зависит: задать его дважды значит однажды разойтись.
  it("радиус только в :root", () => {
    const css = buildThemeCss(blue)
    expect(block(css, ":root")).toContain("--radius: 0.5rem")
    expect(block(css, ".dark")).not.toContain("--radius")
  })

  it("подставляет значения темы, а не соседней", () => {
    const root = block(buildThemeCss(blue), ":root")
    expect(root).toContain(`--primary: ${blue.light.primary}`)
    expect(root).toContain(`--input: ${blue.light.border}`)
    expect(root).toContain(`--sidebar: ${blue.light.card}`)
  })

  it("собирается для каждой темы набора", () => {
    for (const theme of THEMES) {
      const root = block(buildThemeCss(theme), ":root")
      for (const token of ROOT_TOKENS) {
        expect(root, `${theme.name} ${token}`).toContain(`${token}:`)
      }
    }
  })
})
