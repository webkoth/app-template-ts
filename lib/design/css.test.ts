import { describe, expect, it } from "vitest"
import { buildThemeCss } from "./css"
import { SHARED_COLORS, THEMES, findTheme } from "./themes"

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

/**
 * Разбирает блок объявлений (текст между `{` и `}`) в словарь «токен →
 * значение». Один парсер на оба теста ниже: дублировать regex в двух
 * местах — значит однажды поправить его только в одном.
 */
function parseDeclarations(blockCss: string): Record<string, string> {
  const result: Record<string, string> = {}
  for (const line of blockCss.split("\n")) {
    const match = /^\s*(--[\w-]+):\s*(.+);\s*$/.exec(line)
    if (match) {
      result[match[1]] = match[2]
    }
  }
  return result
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

  // Тесты выше проверяют только наличие имени токена, не то, что за ним
  // стоит: --popover: ramp.background вместо ramp.card или --input:
  // ramp.ring вместо ramp.border прошли бы незамеченными. Таблица ниже —
  // явно записанный контракт отображения девяти значений в сорок токенов:
  // поповер повторяет карточку, secondary и accent равны muted, input
  // равен границе, боковая панель собрана из тех же значений, что и
  // остальная разметка, категориальная палитра — primary, highlight,
  // info, warning, rose.
  it("полностью отображает девять значений темы в сорок токенов :root", () => {
    const { light } = blue
    const shared = SHARED_COLORS.light
    const expected: Record<string, string> = {
      "--background": light.background,
      "--foreground": light.foreground,
      "--card": light.card,
      "--card-foreground": light.foreground,
      "--popover": light.card,
      "--popover-foreground": light.foreground,
      "--primary": light.primary,
      "--primary-foreground": light.primaryForeground,
      "--secondary": light.muted,
      "--secondary-foreground": light.foreground,
      "--muted": light.muted,
      "--muted-foreground": light.mutedForeground,
      "--accent": light.muted,
      "--accent-foreground": light.foreground,
      "--destructive": shared.destructive,
      "--success": shared.success,
      "--success-foreground": shared.successForeground,
      "--warning": shared.warning,
      "--warning-foreground": shared.warningForeground,
      "--info": shared.info,
      "--info-foreground": shared.infoForeground,
      "--highlight": shared.highlight,
      "--highlight-foreground": shared.highlightForeground,
      "--border": light.border,
      "--input": light.border,
      "--ring": light.ring,
      "--chart-1": light.primary,
      "--chart-2": shared.highlight,
      "--chart-3": shared.info,
      "--chart-4": shared.warning,
      "--chart-5": shared.rose,
      "--radius": blue.radius,
      "--sidebar": light.card,
      "--sidebar-foreground": light.foreground,
      "--sidebar-primary": light.primary,
      "--sidebar-primary-foreground": light.primaryForeground,
      "--sidebar-accent": light.muted,
      "--sidebar-accent-foreground": light.foreground,
      "--sidebar-border": light.border,
      "--sidebar-ring": light.ring,
    }

    const actual = parseDeclarations(block(buildThemeCss(blue), ":root"))
    expect(Object.keys(actual).sort()).toEqual(Object.keys(expected).sort())
    for (const [token, value] of Object.entries(expected)) {
      expect(actual[token], token).toBe(value)
    }
  })

  // Если в css.ts перепутать местами theme.light и theme.dark при сборке
  // блока .dark, все тесты выше остаются зелёными: имена токенов на месте,
  // и даже полное отображение сверяется только с :root. Берём токены, у
  // которых светлое и тёмное значения темы blue заведомо различны, и
  // проверяем, что .dark собран из theme.dark и SHARED_COLORS.dark, а не
  // из светлых.
  it("не путает режимы: .dark собран из тёмных значений, а не из светлых", () => {
    const dark = parseDeclarations(block(buildThemeCss(blue), ".dark"))
    expect(dark["--background"]).toBe(blue.dark.background)
    expect(dark["--primary"]).toBe(blue.dark.primary)
    expect(dark["--muted-foreground"]).toBe(blue.dark.mutedForeground)
    expect(dark["--destructive"]).toBe(SHARED_COLORS.dark.destructive)
  })
})
