# Стартовая страница и выбор темы — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Заменить рендер markdown на стартовой странице витриной приложения с выбором из пяти готовых тем, а правила перенести на `/docs`.

**Architecture:** Тема описывается девятью значениями на режим в `lib/design/themes.ts`; чистая функция `buildThemeCss` разворачивает их в полный набор из сорока токенов. Тот же текст показывается на превью (инъекция `<style>` на клиенте) и вписывается в `app/globals.css` командой `npm run theme -- <имя>` между маркерами.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind 4, shadcn/Base UI (стиль `base-vega`), Vitest, Playwright, tsx.

Спека: `docs/superpowers/specs/2026-08-28-landing-and-themes-design.md`. Ветка `feature/landing-and-themes` уже создана.

---

## Структура файлов

| Файл | Ответственность |
|---|---|
| `lib/design/themes.ts` | Данные: пять тем, статусные цвета, тема по умолчанию. Единственное место с литеральными цветами |
| `lib/design/themes.test.ts` | Целостность набора тем |
| `lib/design/css.ts` | Чистая `buildThemeCss(theme)` → текст блоков `:root` и `.dark` |
| `lib/design/css.test.ts` | Полнота сорока токенов, оба блока, радиус только в `:root` |
| `lib/design/apply.ts` | Чистая `replaceThemeBlock(css, themeCss)` — замена между маркерами |
| `lib/design/apply.test.ts` | Замена, идемпотентность, ошибка без маркеров |
| `scripts/apply-theme.ts` | Ввод-вывод: прочитать `globals.css`, позвать чистые функции, записать |
| `app/globals.css` | Маркеры `/* theme:start */` и `/* theme:end */` вокруг `:root` и `.dark` |
| `app/page.tsx` | Лендинг: плашка, hero, шаги, витрина, выбор темы, подвал |
| `app/_landing/showcase.tsx` | Витрина компонентов (server component) |
| `app/_landing/theme-picker.tsx` | Выбор темы с живым превью (client component) |
| `app/docs/page.tsx` | Рендер `AGENTS.md`, `CHECKLIST.md` и `docs/commands/*.md` |
| `components/site-nav.tsx` | Пункт «Документы» |
| `tests/e2e/landing.spec.ts` | Смоук лендинга и `/docs` |

---

## Task 1: Данные тем

**Files:**
- Create: `lib/design/themes.ts`
- Test: `lib/design/themes.test.ts`

- [ ] **Step 1: Написать падающий тест**

Создать `lib/design/themes.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { DEFAULT_THEME, THEMES } from "./themes"

const MODES = ["light", "dark"] as const
const RAMP_KEYS = [
  "background",
  "foreground",
  "card",
  "primary",
  "primaryForeground",
  "muted",
  "mutedForeground",
  "border",
  "ring",
] as const

describe("набор тем", () => {
  it("содержит пять тем с уникальными именами", () => {
    expect(THEMES).toHaveLength(5)
    const names = THEMES.map((t) => t.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it("тема по умолчанию — синяя и она есть в наборе", () => {
    expect(DEFAULT_THEME).toBe("blue")
    expect(THEMES.some((t) => t.name === DEFAULT_THEME)).toBe(true)
  })

  // Пропущенное значение обнаружилось бы как невидимая кнопка на чужом
  // контуре, а не при сборке: тип защищает от опечатки в ключе, но не от
  // темы, добавленной копипастой с половиной полей.
  it("каждая тема задаёт все девять значений в обоих режимах", () => {
    for (const theme of THEMES) {
      for (const mode of MODES) {
        for (const key of RAMP_KEYS) {
          expect(theme[mode][key], `${theme.name}.${mode}.${key}`).toMatch(
            /\S/
          )
        }
      }
      expect(theme.radius, `${theme.name}.radius`).toMatch(/rem$/)
      expect(theme.label, `${theme.name}.label`).toMatch(/\S/)
    }
  })
})
```

- [ ] **Step 2: Прогнать тест и убедиться, что он падает**

Run: `npx vitest run lib/design/themes.test.ts`
Expected: FAIL — `Failed to resolve import "./themes"`

- [ ] **Step 3: Написать модуль тем**

Создать `lib/design/themes.ts`:

```ts
/**
 * Темы оформления. Единственное место в проекте, где записаны значения
 * цветов: правило линтера запрещает литеральные цвета в app/** и
 * components/**, а lib/** под него не попадает — значению цвета место
 * рядом с определением темы.
 *
 * Тема объявляет девять значений на режим. Полный набор из сорока токенов
 * разворачивает buildThemeCss из ./css.ts: держать сорок значений на режим
 * руками для пяти тем — это четыреста чисел, которые не остаются
 * согласованными.
 */

/** Основа режима: из неё выводятся все поверхностные и текстовые токены. */
export interface Ramp {
  background: string
  foreground: string
  /** Приподнятая поверхность: карточки, поповеры, боковая панель. */
  card: string
  primary: string
  primaryForeground: string
  muted: string
  mutedForeground: string
  border: string
  ring: string
}

export interface Theme {
  /** Им же зовётся команда: npm run theme -- blue */
  name: string
  /** Им же подписана карточка на витрине. */
  label: string
  radius: string
  light: Ramp
  dark: Ramp
}

/**
 * Цвета, общие для всех тем и не зависящие от оформления: статусы плюс rose
 * как пятый цвет категориальной палитры. «Ошибка» означает одно и то же в
 * любом оформлении, и разводить статусы по темам значит завести пять
 * способов показать одну и ту же ошибку.
 *
 * Имя уточнено после код-ревью задачи 1: rose статусом не является, и
 * интерфейс с именем Statuses врал бы о своём содержимом.
 */
export interface SharedColors {
  destructive: string
  success: string
  successForeground: string
  warning: string
  warningForeground: string
  info: string
  infoForeground: string
  highlight: string
  highlightForeground: string
  /** Пятый цвет категориальной палитры графиков. */
  rose: string
}

export const SHARED_COLORS: Record<"light" | "dark", SharedColors> = {
  light: {
    destructive: "oklch(0.577 0.245 27.325)",
    success: "oklch(0.58 0.14 152)",
    successForeground: "oklch(0.98 0.02 152)",
    warning: "oklch(0.62 0.13 70)",
    warningForeground: "oklch(0.99 0.02 90)",
    info: "oklch(0.53 0.19 262)",
    infoForeground: "oklch(0.98 0.02 262)",
    highlight: "oklch(0.56 0.1 197)",
    highlightForeground: "oklch(0.985 0.02 197)",
    rose: "oklch(0.62 0.2 15)",
  },
  dark: {
    destructive: "oklch(0.704 0.191 22.216)",
    success: "oklch(0.72 0.16 155)",
    successForeground: "oklch(0.16 0.03 155)",
    warning: "oklch(0.8 0.15 80)",
    warningForeground: "oklch(0.18 0.03 80)",
    info: "oklch(0.73 0.14 262)",
    infoForeground: "oklch(0.17 0.04 262)",
    highlight: "oklch(0.76 0.11 197)",
    highlightForeground: "oklch(0.16 0.03 197)",
    rose: "oklch(0.72 0.17 15)",
  },
}

export const THEMES: Theme[] = [
  {
    name: "blue",
    label: "Синяя",
    radius: "0.5rem",
    light: {
      background: "oklch(1 0 0)",
      foreground: "oklch(0.21 0.03 264)",
      card: "oklch(1 0 0)",
      primary: "oklch(0.55 0.22 263)",
      primaryForeground: "oklch(0.98 0.01 264)",
      muted: "oklch(0.968 0.007 264)",
      mutedForeground: "oklch(0.55 0.02 264)",
      border: "oklch(0.928 0.01 264)",
      ring: "oklch(0.55 0.22 263)",
    },
    dark: {
      background: "oklch(0.16 0.02 264)",
      foreground: "oklch(0.98 0.005 264)",
      card: "oklch(0.21 0.025 264)",
      primary: "oklch(0.62 0.19 263)",
      primaryForeground: "oklch(0.15 0.03 264)",
      muted: "oklch(0.27 0.02 264)",
      mutedForeground: "oklch(0.71 0.02 264)",
      border: "oklch(1 0 0 / 12%)",
      ring: "oklch(0.62 0.19 263)",
    },
  },
  {
    name: "neutral",
    label: "Нейтральная",
    radius: "0.625rem",
    light: {
      background: "oklch(1 0 0)",
      foreground: "oklch(0.145 0 0)",
      card: "oklch(1 0 0)",
      primary: "oklch(0.205 0 0)",
      primaryForeground: "oklch(0.985 0 0)",
      muted: "oklch(0.97 0 0)",
      mutedForeground: "oklch(0.556 0 0)",
      border: "oklch(0.922 0 0)",
      ring: "oklch(0.708 0 0)",
    },
    dark: {
      background: "oklch(0.145 0 0)",
      foreground: "oklch(0.985 0 0)",
      card: "oklch(0.205 0 0)",
      primary: "oklch(0.922 0 0)",
      primaryForeground: "oklch(0.205 0 0)",
      muted: "oklch(0.269 0 0)",
      mutedForeground: "oklch(0.708 0 0)",
      border: "oklch(1 0 0 / 10%)",
      ring: "oklch(0.556 0 0)",
    },
  },
  {
    name: "emerald",
    label: "Изумрудная",
    radius: "0.75rem",
    light: {
      background: "oklch(1 0 0)",
      foreground: "oklch(0.19 0.02 165)",
      card: "oklch(1 0 0)",
      primary: "oklch(0.55 0.13 162)",
      primaryForeground: "oklch(0.98 0.02 162)",
      muted: "oklch(0.965 0.01 165)",
      mutedForeground: "oklch(0.53 0.02 165)",
      border: "oklch(0.92 0.012 165)",
      ring: "oklch(0.55 0.13 162)",
    },
    dark: {
      background: "oklch(0.15 0.02 165)",
      foreground: "oklch(0.97 0.01 165)",
      card: "oklch(0.2 0.025 165)",
      primary: "oklch(0.7 0.14 162)",
      primaryForeground: "oklch(0.15 0.03 162)",
      muted: "oklch(0.26 0.02 165)",
      mutedForeground: "oklch(0.71 0.02 165)",
      border: "oklch(1 0 0 / 12%)",
      ring: "oklch(0.7 0.14 162)",
    },
  },
  {
    name: "graphite",
    label: "Графит с оранжевым",
    radius: "0.375rem",
    light: {
      background: "oklch(0.995 0.002 60)",
      foreground: "oklch(0.17 0.005 60)",
      card: "oklch(1 0 0)",
      primary: "oklch(0.62 0.19 42)",
      primaryForeground: "oklch(0.99 0.01 60)",
      muted: "oklch(0.965 0.006 60)",
      mutedForeground: "oklch(0.53 0.012 60)",
      border: "oklch(0.92 0.008 60)",
      ring: "oklch(0.62 0.19 42)",
    },
    dark: {
      background: "oklch(0.14 0.005 60)",
      foreground: "oklch(0.98 0.004 60)",
      card: "oklch(0.19 0.006 60)",
      primary: "oklch(0.7 0.17 45)",
      primaryForeground: "oklch(0.16 0.02 45)",
      muted: "oklch(0.26 0.008 60)",
      mutedForeground: "oklch(0.71 0.012 60)",
      border: "oklch(1 0 0 / 12%)",
      ring: "oklch(0.7 0.17 45)",
    },
  },
  {
    name: "violet",
    label: "Фиолетовая",
    radius: "0.875rem",
    light: {
      background: "oklch(1 0 0)",
      foreground: "oklch(0.19 0.02 295)",
      card: "oklch(1 0 0)",
      primary: "oklch(0.54 0.24 293)",
      primaryForeground: "oklch(0.98 0.01 293)",
      muted: "oklch(0.968 0.008 295)",
      mutedForeground: "oklch(0.54 0.02 295)",
      border: "oklch(0.925 0.012 295)",
      ring: "oklch(0.54 0.24 293)",
    },
    dark: {
      background: "oklch(0.15 0.02 295)",
      foreground: "oklch(0.98 0.008 295)",
      card: "oklch(0.2 0.025 295)",
      primary: "oklch(0.65 0.2 293)",
      primaryForeground: "oklch(0.15 0.03 293)",
      muted: "oklch(0.27 0.02 295)",
      mutedForeground: "oklch(0.72 0.02 295)",
      border: "oklch(1 0 0 / 12%)",
      ring: "oklch(0.65 0.2 293)",
    },
  },
]

/** Тема шаблона по умолчанию. Решение владельца. */
export const DEFAULT_THEME = "blue"

export function findTheme(name: string): Theme | undefined {
  return THEMES.find((t) => t.name === name)
}
```

- [ ] **Step 4: Прогнать тест и убедиться, что он проходит**

Run: `npx vitest run lib/design/themes.test.ts`
Expected: PASS — 3 теста

- [ ] **Step 5: Коммит**

```bash
git add lib/design/themes.ts lib/design/themes.test.ts
git commit -m "feat: пять тем оформления как данные"
```

---

## Task 2: Сборка CSS темы

**Files:**
- Create: `lib/design/css.ts`
- Test: `lib/design/css.test.ts`

- [ ] **Step 1: Написать падающий тест**

Создать `lib/design/css.test.ts`:

```ts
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
  "--background", "--foreground", "--card", "--card-foreground",
  "--popover", "--popover-foreground", "--primary", "--primary-foreground",
  "--secondary", "--secondary-foreground", "--muted", "--muted-foreground",
  "--accent", "--accent-foreground", "--destructive", "--success",
  "--success-foreground", "--warning", "--warning-foreground", "--info",
  "--info-foreground", "--highlight", "--highlight-foreground", "--border",
  "--input", "--ring", "--chart-1", "--chart-2", "--chart-3", "--chart-4",
  "--chart-5", "--radius", "--sidebar", "--sidebar-foreground",
  "--sidebar-primary", "--sidebar-primary-foreground", "--sidebar-accent",
  "--sidebar-accent-foreground", "--sidebar-border", "--sidebar-ring",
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
```

- [ ] **Step 2: Прогнать тест и убедиться, что он падает**

Run: `npx vitest run lib/design/css.test.ts`
Expected: FAIL — `Failed to resolve import "./css"`

- [ ] **Step 3: Написать генератор**

Создать `lib/design/css.ts`:

```ts
/**
 * Сборка CSS темы. Чистая функция: её результат и инъектится в страницу для
 * превью, и вписывается в app/globals.css командой npm run theme. Поэтому
 * «как выглядело» и «что применилось» не могут разойтись.
 *
 * Правила вывода взяты из самого globals.css, каким он был до появления тем:
 * поповер повторяет карточку, secondary и accent равны muted, input равен
 * границе. Боковая панель собирается из тех же значений — отдельной палитры
 * у неё нет.
 */

import { SHARED_COLORS, type Ramp, type SharedColors, type Theme } from "./themes"

const INDENT = "    "

function declarations(ramp: Ramp, shared: SharedColors): [string, string][] {
  return [
    ["--background", ramp.background],
    ["--foreground", ramp.foreground],
    ["--card", ramp.card],
    ["--card-foreground", ramp.foreground],
    ["--popover", ramp.card],
    ["--popover-foreground", ramp.foreground],
    ["--primary", ramp.primary],
    ["--primary-foreground", ramp.primaryForeground],
    ["--secondary", ramp.muted],
    ["--secondary-foreground", ramp.foreground],
    ["--muted", ramp.muted],
    ["--muted-foreground", ramp.mutedForeground],
    ["--accent", ramp.muted],
    ["--accent-foreground", ramp.foreground],
    ["--destructive", shared.destructive],
    ["--success", shared.success],
    ["--success-foreground", shared.successForeground],
    ["--warning", shared.warning],
    ["--warning-foreground", shared.warningForeground],
    ["--info", shared.info],
    ["--info-foreground", shared.infoForeground],
    ["--highlight", shared.highlight],
    ["--highlight-foreground", shared.highlightForeground],
    ["--border", ramp.border],
    ["--input", ramp.border],
    ["--ring", ramp.ring],
    // Категориальная палитра: главный акцент, бирюзовый, синий, жёлтый, роза.
    ["--chart-1", ramp.primary],
    ["--chart-2", shared.highlight],
    ["--chart-3", shared.info],
    ["--chart-4", shared.warning],
    ["--chart-5", shared.rose],
    ["--sidebar", ramp.card],
    ["--sidebar-foreground", ramp.foreground],
    ["--sidebar-primary", ramp.primary],
    ["--sidebar-primary-foreground", ramp.primaryForeground],
    ["--sidebar-accent", ramp.muted],
    ["--sidebar-accent-foreground", ramp.foreground],
    ["--sidebar-border", ramp.border],
    ["--sidebar-ring", ramp.ring],
  ]
}

function rule(selector: string, pairs: [string, string][]): string {
  const body = pairs.map(([k, v]) => `${INDENT}${k}: ${v};`).join("\n")
  return `${selector} {\n${body}\n}`
}

export function buildThemeCss(theme: Theme): string {
  // Радиус только в :root: от режима он не зависит, а объявленный дважды
  // однажды разойдётся между светлой и тёмной.
  const light: [string, string][] = [
    ...declarations(theme.light, SHARED_COLORS.light),
    ["--radius", theme.radius],
  ]
  return [
    rule(":root", light),
    rule(".dark", declarations(theme.dark, SHARED_COLORS.dark)),
  ].join("\n\n")
}
```

- [ ] **Step 4: Прогнать тест и убедиться, что он проходит**

Run: `npx vitest run lib/design/css.test.ts`
Expected: PASS — 5 тестов

- [ ] **Step 5: Коммит**

```bash
git add lib/design/css.ts lib/design/css.test.ts
git commit -m "feat: сборка CSS темы из девяти значений на режим"
```

---

## Task 3: Замена блока в globals.css

**Files:**
- Create: `lib/design/apply.ts`
- Test: `lib/design/apply.test.ts`

- [ ] **Step 1: Написать падающий тест**

Создать `lib/design/apply.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { END_MARKER, START_MARKER, replaceThemeBlock } from "./apply"

const FILE = `@import "tailwindcss";

${START_MARKER}
:root {
    --primary: старое;
}
${END_MARKER}

@layer base {
  body { color: red; }
}
`

const THEME = `:root {\n    --primary: новое;\n}`

describe("replaceThemeBlock", () => {
  it("заменяет то, что между маркерами", () => {
    const out = replaceThemeBlock(FILE, THEME)
    expect(out).toContain("--primary: новое")
    expect(out).not.toContain("--primary: старое")
  })

  it("не трогает остальной файл", () => {
    const out = replaceThemeBlock(FILE, THEME)
    expect(out).toContain('@import "tailwindcss";')
    expect(out).toContain("body { color: red; }")
    expect(out).toContain(START_MARKER)
    expect(out).toContain(END_MARKER)
  })

  // Команду выполняют повторно — примерили одну тему, вернулись к прежней.
  // Без идемпотентности файл рос бы вложенными блоками при каждом прогоне.
  it("идемпотентна", () => {
    const once = replaceThemeBlock(FILE, THEME)
    expect(replaceThemeBlock(once, THEME)).toBe(once)
  })

  it("без маркеров бросает понятную ошибку, а не портит файл", () => {
    expect(() => replaceThemeBlock("@import 'tailwindcss';", THEME)).toThrow(
      /маркер/i
    )
  })
})
```

- [ ] **Step 2: Прогнать тест и убедиться, что он падает**

Run: `npx vitest run lib/design/apply.test.ts`
Expected: FAIL — `Failed to resolve import "./apply"`

- [ ] **Step 3: Написать функцию замены**

Создать `lib/design/apply.ts`:

```ts
/**
 * Замена блока темы в app/globals.css. Чистая функция: весь ввод-вывод
 * держит scripts/apply-theme.ts.
 *
 * Границей служат маркеры-комментарии, а не поиск «:root {» по тексту:
 * :root встречается и в других местах файла, и однажды скрипт заменил бы
 * не то. Маркер — это явный договор файла со скриптом.
 */

export const START_MARKER = "/* theme:start — не править руками, см. npm run theme */"
export const END_MARKER = "/* theme:end */"

export function replaceThemeBlock(css: string, themeCss: string): string {
  const start = css.indexOf(START_MARKER)
  const end = css.indexOf(END_MARKER)

  if (start < 0 || end < 0 || end < start) {
    throw new Error(
      `В app/globals.css не найдены маркеры темы.\n` +
        `Ожидались строки:\n  ${START_MARKER}\n  ${END_MARKER}\n` +
        `Без них неясно, что заменять, и переписывать файл наугад нельзя.`
    )
  }

  return (
    css.slice(0, start + START_MARKER.length) +
    "\n" +
    themeCss.trim() +
    "\n" +
    css.slice(end)
  )
}
```

- [ ] **Step 4: Прогнать тест и убедиться, что он проходит**

Run: `npx vitest run lib/design/apply.test.ts`
Expected: PASS — 4 теста

- [ ] **Step 5: Коммит**

```bash
git add lib/design/apply.ts lib/design/apply.test.ts
git commit -m "feat: замена блока темы между маркерами"
```

---

## Task 4: Маркеры в globals.css

**Files:**
- Modify: `app/globals.css:58` (перед `:root {`) и `app/globals.css:147` (после закрывающей скобки `.dark`)
- Modify: `lib/design/themes.ts` (перенос смысловых комментариев)

- [ ] **Step 1: Спасти смысловые комментарии**

Внутри `:root` сейчас живут объяснения, зачем нужны `--info`, `--highlight` и
категориальная палитра. Генератор затрёт их на следующей задаче, а знание
это нужное — перенести его в `lib/design/themes.ts`, к объявлению
`SHARED_COLORS`:

Doc-comment у `SHARED_COLORS` уже объясняет, почему эти цвета общие для всех
тем. Добавить к нему три строки про смысл отдельных цветов — именно они
пропадут вместе с блоком `:root`:

```ts
 * info — нейтральное информирование: сообщить нужно, но это не успех и не
 * проблема; для главного действия есть primary.
 * highlight — вторичный акцент для меток и выделения сущностей, не статус.
 * rose — пятый цвет категориальной палитры графиков.
```

- [ ] **Step 2: Поставить маркеры**

Открыть `app/globals.css`. Перед строкой `:root {` вставить:

```css
/* theme:start — не править руками, см. npm run theme */
```

После закрывающей скобки блока `.dark` (строка `}` перед `@layer base`) вставить:

```css
/* theme:end */
```

Между маркерами обязаны оказаться оба блока целиком — `:root` и `.dark`, ничего больше.

- [ ] **Step 3: Проверить сборку**

Run: `npm run build`
Expected: сборка проходит, маршруты `/`, `/expenses`, `/users`, `/audit`, `/login` на месте

- [ ] **Step 4: Коммит**

```bash
git add app/globals.css lib/design/themes.ts
git commit -m "chore: маркеры блока темы в globals.css"
```

---

## Task 5: Команда npm run theme

**Files:**
- Create: `scripts/apply-theme.ts`
- Modify: `package.json` (раздел `scripts`)

- [ ] **Step 1: Написать скрипт**

Создать `scripts/apply-theme.ts`:

```ts
/**
 * Применение темы: npm run theme -- <имя>
 *
 * Единственное место с вводом-выводом. Вся логика — в чистых функциях
 * lib/design, и они же покрыты тестами.
 *
 * prettier в этом проекте форматирует только ts и tsx, до globals.css не
 * доходит: текст, который пишет buildThemeCss, обязан быть опрятным сразу —
 * переформатировать его потом нечем.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { replaceThemeBlock } from "../lib/design/apply"
import { buildThemeCss } from "../lib/design/css"
import { THEMES, findTheme } from "../lib/design/themes"

const GLOBALS = "app/globals.css"

function list(): string {
  return THEMES.map((t) => `  ${t.name.padEnd(10)} ${t.label}`).join("\n")
}

const name = process.argv[2]

if (!name) {
  console.error(`Укажи тему: npm run theme -- <имя>\n\nДоступные:\n${list()}`)
  process.exit(1)
}

const theme = findTheme(name)
if (!theme) {
  console.error(`Темы «${name}» нет.\n\nДоступные:\n${list()}`)
  process.exit(1)
}

const css = readFileSync(GLOBALS, "utf8")
writeFileSync(GLOBALS, replaceThemeBlock(css, buildThemeCss(theme)), "utf8")
console.log(`Тема «${theme.label}» применена в ${GLOBALS}.`)
console.log("Проверь глазами: npm run dev, обе темы, светлая и тёмная.")
```

- [ ] **Step 2: Добавить команду в package.json**

В раздел `scripts` файла `package.json`, после строки `"test": "vitest run",` вставить:

```json
    "theme": "tsx scripts/apply-theme.ts",
```

- [ ] **Step 3: Проверить отказ без аргумента**

Run: `npm run theme`
Expected: список из пяти тем, код возврата 1

- [ ] **Step 4: Проверить отказ на неизвестном имени**

Run: `npm run theme -- маджента`
Expected: `Темы «маджента» нет.` и список, код возврата 1

- [ ] **Step 5: Применить тему по умолчанию**

Run: `npm run theme -- blue`
Expected: `Тема «Синяя» применена в app/globals.css.`

Проверить `git diff app/globals.css`: заменилось только между маркерами, `@theme inline` и `@layer base` не тронуты.

- [ ] **Step 6: Проверить сборку и тесты**

Run: `npm run build && npm run test`
Expected: сборка проходит, все unit-тесты зелёные

- [ ] **Step 7: Коммит**

```bash
git add scripts/apply-theme.ts package.json app/globals.css
git commit -m "feat: команда npm run theme и синяя тема по умолчанию"
```

---

## Task 6: Маршрут /docs

**Files:**
- Create: `app/docs/page.tsx`
- Modify: `components/site-nav.tsx:5-10`

- [ ] **Step 1: Создать страницу**

Создать `app/docs/page.tsx` — сюда переезжает то, что раньше рендерила `/`:

```tsx
import { readFileSync, readdirSync } from "node:fs"
import { requireUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { MarkdownView } from "@/components/markdown-view"

function readOrNote(path: string): string {
  try {
    return readFileSync(path, "utf8")
  } catch {
    return `Файл ${path} не найден.`
  }
}

function readCommands(): { name: string; body: string }[] {
  try {
    return readdirSync("docs/commands")
      .filter((f) => f.endsWith(".md"))
      .sort()
      .map((f) => ({
        name: `/${f.replace(/\.md$/, "")}`,
        body: readFileSync(`docs/commands/${f}`, "utf8"),
      }))
  } catch {
    return []
  }
}

export default async function DocsPage() {
  await requireUser()
  const commands = readCommands()

  return (
    <PageMain className="flex flex-col gap-8">
      <div>
        <h1>Правила и команды</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ровно те файлы, которые читает агент перед каждой правкой. Страница
          показывает их с диска, поэтому разойтись с настоящими они не могут.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-medium">Что умеет это приложение</h2>
        <MarkdownView source={readOrNote("CHECKLIST.md")} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Как здесь работают</h2>
        <MarkdownView source={readOrNote("AGENTS.md")} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Команды</h2>
        {commands.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Каталог docs/commands не найден.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {commands.map((c) => (
              <div key={c.name}>
                <div className="mb-2 font-mono text-sm">{c.name}</div>
                <MarkdownView source={c.body} />
              </div>
            ))}
          </div>
        )}
      </section>
    </PageMain>
  )
}
```

- [ ] **Step 2: Добавить пункт в навигацию**

В `components/site-nav.tsx` заменить массив `LINKS` на:

```tsx
const LINKS = [
  { href: "/", label: "Главная", min: "viewer" },
  { href: "/expenses", label: "Расходы", min: "viewer" },
  { href: "/users", label: "Пользователи", min: "admin" },
  { href: "/audit", label: "Журнал", min: "admin" },
  // Ссылка нужна именно здесь: единственная ссылка на /docs с лендинга
  // осиротела бы, когда лендинг заменят настоящей главной.
  { href: "/docs", label: "Документы", min: "viewer" },
] as const
```

- [ ] **Step 3: Проверить**

Run: `npm run typecheck && npm run lint && npm run build`
Expected: всё проходит, в списке маршрутов появился `/docs`

- [ ] **Step 4: Коммит**

```bash
git add app/docs/page.tsx components/site-nav.tsx
git commit -m "feat: правила и команды переезжают на /docs"
```

---

## Task 7: Витрина компонентов

**Files:**
- Create: `app/_landing/showcase.tsx`

- [ ] **Step 1: Написать витрину**

Создать `app/_landing/showcase.tsx`. Server component: интерактивности здесь нет, показываются состояния.

```tsx
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

/**
 * Витрина: те же элементы, из которых собраны /expenses и /users. Смысл в
 * том, чтобы человек увидел не палитру, а рабочие состояния — включая
 * ошибку валидации и пустую таблицу, которые обычно замечают поздно.
 */
function Section({
  title,
  note,
  children,
}: {
  title: string
  note: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  )
}

const ROWS = [
  { date: "28.08.2026", title: "Подписка на трекер", sum: "2 490,00 ₽" },
  { date: "21.08.2026", title: "Монитор", sum: "31 990,00 ₽" },
  { date: "14.08.2026", title: "Курьерская доставка", sum: "450,00 ₽" },
]

export function Showcase() {
  return (
    <div className="flex flex-col gap-10">
      <Section title="Кнопки" note="Главное действие, второстепенное, опасное.">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Добавить</Button>
          <Button variant="secondary">Вторичная</Button>
          <Button variant="outline">С рамкой</Button>
          <Button variant="ghost">Призрак</Button>
          <Button variant="destructive">Удалить</Button>
          <Button variant="link">Ссылка</Button>
          <Button disabled>Недоступна</Button>
        </div>
      </Section>

      <Section
        title="Поля и ошибки"
        note="Ошибка возвращается формой, а не бросается: так устроены все мутации."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-2">
            <Label htmlFor="showcase-title">Назначение</Label>
            <Input id="showcase-title" defaultValue="Подписка на трекер" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="showcase-amount">Сумма</Label>
            <Input
              id="showcase-amount"
              aria-invalid
              defaultValue="двенадцать"
            />
          </div>
          <Button>Сохранить</Button>
        </div>
        <p className="text-sm text-destructive">Сумма не похожа на число</p>
      </Section>

      <Section title="Роли и статусы" note="Права: viewer, editor, admin.">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>admin</Badge>
          <Badge variant="secondary">editor</Badge>
          <Badge variant="outline">viewer</Badge>
          <Badge variant="destructive">отключён</Badge>
        </div>
      </Section>

      <Section title="Карточки-метрики" note="Тот же приём, что на /expenses.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <CardDescription>Всего</CardDescription>
              <CardTitle className="text-lg">34 930,00 ₽</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Подписки · 7%</CardDescription>
              <CardTitle className="text-lg">2 490,00 ₽</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Техника · 92%</CardDescription>
              <CardTitle className="text-lg">31 990,00 ₽</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Логистика · 1%</CardDescription>
              <CardTitle className="text-lg">450,00 ₽</CardTitle>
            </CardHeader>
          </Card>
        </div>
      </Section>

      <Section title="Таблица" note="С данными и пустая — оба состояния.">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Дата</TableHead>
              <TableHead>Назначение</TableHead>
              <TableHead className="text-right">Сумма</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROWS.map((r) => (
              <TableRow key={r.title}>
                <TableCell>{r.date}</TableCell>
                <TableCell>{r.title}</TableCell>
                <TableCell className="text-right">{r.sum}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <Card size="sm">
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Пока ничего не добавлено — заполни форму выше.
            </p>
          </CardContent>
        </Card>
      </Section>
    </div>
  )
}
```

- [ ] **Step 2: Проверить**

Run: `npm run typecheck && npm run lint`
Expected: проходит. Если линтер ругается на цвет — значит в разметку попал литерал, его быть не должно

- [ ] **Step 3: Коммит**

```bash
git add app/_landing/showcase.tsx
git commit -m "feat: витрина компонентов для стартовой страницы"
```

---

## Task 8: Выбор темы с живым превью

**Files:**
- Create: `app/_landing/theme-picker.tsx`

- [ ] **Step 1: Написать компонент**

Создать `app/_landing/theme-picker.tsx`:

```tsx
"use client"

import { useState, useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"
import { buildThemeCss } from "@/lib/design/css"
import { DEFAULT_THEME, THEMES, findTheme } from "@/lib/design/themes"

/** Значение переключается один раз при гидрации, подписываться не на что. */
const subscribeToNothing = () => () => {}

/**
 * true только на клиенте. Инъекция <style> на сервере дала бы расхождение
 * гидрации: выбранной темы на сервере ещё нет.
 */
function useMounted() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  )
}

export function ThemePicker() {
  const [preview, setPreview] = useState<string | null>(null)
  const mounted = useMounted()
  const theme = preview ? findTheme(preview) : undefined

  return (
    <div className="flex flex-col gap-4">
      {/*
        Блок стоит в документе позже globals.css, специфичность та же —
        значит побеждает он. !important не нужен. Внутри и :root, и .dark,
        причём .dark идёт вторым, поэтому в тёмной теме выигрывает он.
      */}
      {mounted && theme ? <style>{buildThemeCss(theme)}</style> : null}

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {THEMES.map((t) => (
          <button
            key={t.name}
            type="button"
            onClick={() => setPreview(t.name)}
            data-testid={`theme-${t.name}`}
            aria-pressed={preview === t.name}
            className="flex flex-col gap-2 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted aria-pressed:border-ring"
          >
            <span className="flex gap-1.5">
              <span
                className="size-5 rounded-full border border-border"
                style={{ background: t.light.primary }}
              />
              <span
                className="size-5 rounded-full border border-border"
                style={{ background: t.light.muted }}
              />
              <span
                className="size-5 rounded-full border border-border"
                style={{ background: t.dark.background }}
              />
            </span>
            <span className="text-sm font-medium">{t.label}</span>
            <code className="text-xs text-muted-foreground">{t.name}</code>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-muted-foreground">
          {theme ? (
            <>
              Примерка. Чтобы оставить насовсем, выполни{" "}
              <code className="font-mono">npm run theme -- {theme.name}</code>
            </>
          ) : (
            <>
              Тема проекта — <code className="font-mono">{DEFAULT_THEME}</code>.
              Нажми на карточку, чтобы примерить другую.
            </>
          )}
        </p>
        {theme ? (
          <Button variant="outline" size="sm" onClick={() => setPreview(null)}>
            Вернуть тему проекта
          </Button>
        ) : null}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Проверить**

Run: `npm run typecheck && npm run lint`
Expected: проходит

- [ ] **Step 3: Коммит**

```bash
git add app/_landing/theme-picker.tsx
git commit -m "feat: выбор темы с живым превью"
```

---

## Task 9: Лендинг на «/»

**Files:**
- Modify: `app/page.tsx` (переписывается целиком)

- [ ] **Step 1: Переписать страницу**

Заменить содержимое `app/page.tsx` на:

```tsx
import Link from "next/link"
import { headers } from "next/headers"
import { requireUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { EnvBadge } from "@/components/env-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { readBuildInfo } from "@/lib/build-info"
import { Showcase } from "./_landing/showcase"
import { ThemePicker } from "./_landing/theme-picker"

/**
 * Стартовая страница шаблона: что это, как начать и как всё выглядит.
 *
 * Текст ниже — обычный текст, а не чтение файлов с диска: это страница
 * конкретного приложения, и правит её владелец. Правила и команды живут на
 * /docs и читаются оттуда.
 *
 * Страница удаляется вместе с разделом «Расходы», когда появляется первая
 * настоящая фича, — строка в CHECKLIST.md об этом напоминает. lib/design
 * при этом остаётся: npm run theme работает и без витрины.
 */
const STEPS = [
  {
    title: "Скажи «хочу сделать…»",
    body: "Запустится проектирование: сначала письменный дизайн и согласие, потом код. На боевом контуре это дешевле, чем непродуманная правка.",
  },
  {
    title: "Доставка — командой /ship",
    body: "Ветка, проверки, merge в main, деплой. Процесс уже описан; обход шагов ломает ровно те проверки, что стоят между правкой и людьми.",
  },
  {
    title: "Сломалось — /rollback",
    body: "Экран или расчёт возвращает предыдущая доставка за минуты. Состояние контура покажет /status, что происходит сейчас — /logs.",
  },
]

export default async function HomePage() {
  await requireUser()
  const host = (await headers()).get("host") ?? "localhost:3000"
  const build = readBuildInfo()

  return (
    <PageMain className="flex flex-col gap-12">
      <EnvBadge url={host} />

      <section className="flex flex-col gap-4">
        <h1>Внутреннее приложение на этом шаблоне</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Стек, авторизация, роли, журнал аудита, резервные копии и боевой
          контур — уже на месте. Дальше это приложение развивают доменные
          специалисты через ИИ-агента: разработчика в проекте нет, последнее
          слово по любому изменению за владельцем.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button render={<Link href="/expenses" />} nativeButton={false}>
            Посмотреть образцовый раздел
          </Button>
          <Button
            variant="outline"
            render={<Link href="/docs" />}
            nativeButton={false}
          >
            Правила и команды
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-medium">Как начать</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <Card key={s.title}>
              <CardHeader>
                <CardTitle>{s.title}</CardTitle>
                <CardDescription>{s.body}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-medium">Из чего собирается интерфейс</h2>
          <p className="text-sm text-muted-foreground">
            Те же элементы, из которых собраны разделы приложения. Новые
            экраны выглядят так же — это не отдельная витринная вёрстка.
          </p>
        </div>
        <Showcase />
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-medium">Оформление</h2>
          <p className="text-sm text-muted-foreground">
            Пять готовых тем. Примерка идёт живьём и ничего не сохраняет;
            выбранная тема вписывается в стили командой и уезжает на контур
            одна.
          </p>
        </div>
        <ThemePicker />
      </section>

      <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
        <Link href="/docs" className="hover:text-foreground">
          Правила и команды
        </Link>
        <span className="mx-2">·</span>
        <span>сборка {build.commit}</span>
      </footer>
    </PageMain>
  )
}
```

- [ ] **Step 2: Проверить в браузере**

Run: `npm run dev`

Открыть `http://localhost:3000`, войти. Проверить: обе темы (светлая и тёмная), мобильная ширина, консоль браузера чистая. Нажать на карточку темы — цвета меняются; «Вернуть тему проекта» — возвращаются.

Особое внимание: `Button` в роли ссылки требует `render` и `nativeButton={false}`; ошибка Base UI видна только в консоли живого браузера.

- [ ] **Step 3: Проверить сборку**

Run: `npm run typecheck && npm run lint && npm run test && npm run build`
Expected: всё зелёное

- [ ] **Step 4: Коммит**

```bash
git add app/page.tsx
git commit -m "feat: стартовая страница становится витриной приложения"
```

---

## Task 10: E2e

**Files:**
- Create: `tests/e2e/landing.spec.ts`
- Modify: `tests/e2e/auth.spec.ts:88-93` (список `GUARDED`)

- [ ] **Step 1: Добавить /docs в список защищённых маршрутов**

В `tests/e2e/auth.spec.ts` заменить массив `GUARDED` на:

```ts
const GUARDED = [
  { path: "/", min: "viewer" },
  { path: "/expenses", min: "viewer" },
  { path: "/docs", min: "viewer" },
  { path: "/users", min: "admin" },
  { path: "/audit", min: "admin" },
] as const
```

- [ ] **Step 2: Написать смоук лендинга**

Создать `tests/e2e/landing.spec.ts`:

```ts
import { expect, test } from "@playwright/test"
import { makeUser, signIn } from "./helpers"

test("лендинг показывает витрину и шаги", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(page.getByText("Как начать")).toBeVisible()
  await expect(page.getByRole("button", { name: "Добавить" })).toBeVisible()
})

// Превью — единственное, ради чего на этой странице вообще есть клиентский
// код. Если инъекция <style> перестанет работать, страница останется целой
// на вид, и заметить это будет нечем.
test("клик по теме меняет применённый токен", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  const primary = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--primary")
        .trim()
    )

  const before = await primary()
  await page.getByTestId("theme-emerald").click()
  await expect.poll(primary).not.toBe(before)

  await page.getByRole("button", { name: "Вернуть тему проекта" }).click()
  await expect.poll(primary).toBe(before)
})

test("правила и команды открываются на /docs", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  await page.goto("/docs")
  // Проверяем заголовок самой страницы, а не текст из AGENTS.md: там первой
  // строкой стоит имя приложения, и после переименования при установке тест
  // падал бы у каждого, кто развернул шаблон.
  await expect(
    page.getByRole("heading", { name: "Правила и команды" })
  ).toBeVisible()
  await expect(page.getByText("Как здесь работают")).toBeVisible()
})
```

- [ ] **Step 3: Прогнать e2e**

Run: `CI=1 E2E_PORT=3111 npm run test:e2e`
Expected: PASS — прежние 12 тестов плюс 3 новых

Порт задан явно: на машине разработчика 3000 бывает занят, и dev-сервер Next откажется поднимать второй экземпляр того же проекта.

- [ ] **Step 4: Коммит**

```bash
git add tests/e2e/landing.spec.ts tests/e2e/auth.spec.ts
git commit -m "test: смоук лендинга, превью темы и /docs"
```

---

## Task 11: Документы

**Files:**
- Modify: `CHECKLIST.md` (реестр возможностей)
- Modify: `AGENTS.md` (структура каталогов, разрешённые исключения)
- Modify: `docs/superpowers/specs/2026-08-26-app-template-design.md` (секция «Главная страница»)

- [ ] **Step 1: Реестр возможностей**

В `CHECKLIST.md`, в таблицу «Что приложение умеет», после строки про образцовый раздел «Расходы» добавить:

```markdown
| Стартовая страница-витрина | `included` | лендинг, витрина компонентов и выбор темы. **Удалить** вместе с разделом «Расходы», когда появится первая настоящая фича; `lib/design/` при этом остаётся — `npm run theme` работает и без витрины |
| Готовые темы оформления | `included` | пять тем, применение командой `npm run theme -- <имя>`; по умолчанию синяя. Рантайм-переключателя для сотрудников нет намеренно |
| Правила и команды в интерфейсе | `included` | маршрут `/docs`, читает файлы репозитория с диска |
```

- [ ] **Step 2: Структура каталогов в AGENTS.md**

В `AGENTS.md`, в раздел «Структура каталогов», после строки про `lib/auth/` добавить:

```markdown
- `lib/design/` — темы оформления: данные тем, сборка CSS, замена блока в
  `globals.css`. Без React и I/O; ввод-вывод держит `scripts/apply-theme.ts`.
```

- [ ] **Step 3: Разрешённые исключения в AGENTS.md**

В `AGENTS.md` заменить строку `(пока пусто)` в разделе «Разрешённые исключения» на:

```markdown
- **Литеральные цвета в `lib/design/themes.ts`.** Правило запрещает их в
  `app/**` и `components/**` — там цвет обязан быть семантическим токеном.
  Но сами значения токенов где-то записаны быть должны, и это место —
  определение темы. Линтер туда не смотрит, потому что `lib/**` не входит
  в область правила; в разметку значения попадают только через импорт.
```

- [ ] **Step 4: Пометка в старой спеке**

В `docs/superpowers/specs/2026-08-26-app-template-design.md`, в начало секции «Главная страница», сразу после заголовка, вставить:

```markdown
**Изменение от 2026-08-28.** Описанное ниже поведение снято: рендер
`AGENTS.md`, `CHECKLIST.md` и команд переехал на `/docs`, а `/` стала
витриной приложения с выбором темы. Свойство «человек видит ровно тот
текст, который читает агент» сохранено, оно просто перестало быть первым
экраном. См. `2026-08-28-landing-and-themes-design.md`.
```

- [ ] **Step 5: Проверить, что реестр открывается в приложении**

Run: `npm run dev`, открыть `/docs`
Expected: новые строки реестра видны на странице — она читает файл с диска

- [ ] **Step 6: Коммит**

```bash
git add CHECKLIST.md AGENTS.md docs/superpowers/specs/2026-08-26-app-template-design.md
git commit -m "docs: реестр, структура и исключение для цветов темы"
```

---

## Task 12: Доставка

- [ ] **Step 1: Полный набор проверок**

Run: `npm run format && npm run lint && npm run typecheck && npm run test`
Expected: всё зелёное

- [ ] **Step 2: E2e**

Run: `CI=1 E2E_PORT=3111 npm run test:e2e`
Expected: 15 тестов зелёные

- [ ] **Step 3: Глазами в браузере**

Run: `npm run dev`

Пройти: `/` в светлой и тёмной теме, мобильная ширина, консоль чистая; примерка каждой из пяти тем; `/docs`; `/expenses` — убедиться, что новая тема не сломала образцовый раздел.

- [ ] **Step 4: Доставка**

Выполнить `/ship` для ветки `feature/landing-and-themes`.

---

## Проверка плана на полноту

| Требование спеки | Задача |
|---|---|
| Шесть блоков страницы `/` | 7, 8, 9 |
| Hero — текст в компоненте, не чтение с диска | 9 |
| Витрина на установленных примитивах | 7 |
| Пять тем, по умолчанию синяя | 1, 5 |
| Вывод сорока токенов из девяти значений | 2 |
| Маркеры и замена блока | 3, 4 |
| `npm run theme -- <имя>` | 5 |
| Превью с инъекцией после монтирования | 8 |
| `/docs` и пункт навигации | 6 |
| Три строки реестра | 11 |
| Unit на полноту токенов, идемпотентность, ошибку без маркеров | 1, 2, 3 |
| `/docs` в `GUARDED`, смоук лендинга и превью | 10 |
| Правки `AGENTS.md` и старой спеки | 11 |
