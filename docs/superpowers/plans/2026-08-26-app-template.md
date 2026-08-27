# Стартовый шаблон приложения — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Собрать репозиторий `app-template`, из которого сотрудник одной командой разворачивает своё приложение со стеком, правилами для агентов и боевым контуром на общем VPS.

**Architecture:** Next.js App Router + Prisma + PostgreSQL. Правила живут одной копией в `AGENTS.md`, `CLAUDE.md` — указатель. Команды — канон в `docs/commands/` с однострочными обёртками под Claude Code и Cursor. Один контур: production на `main`, деплой через GitHub Actions по SSH, провижининг — скриптом `app-provision` на сервере.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind 4, shadcn/ui (стиль `base-mira`, Base UI), Prisma 6, PostgreSQL 18, Zod, Vitest, Playwright, pm2, nginx, GitHub Actions.

**Спека:** `docs/superpowers/specs/2026-08-26-app-template-design.md`

---

## Отклонения от спеки

Одно, осознанное:

**`lib/auth/env.ts` не переносится.** В дереве спеки он есть — как в `it.infrastructure`. Но спека же требует `lib/env.ts` с Zod-схемой, и два модуля с разными правилами валидации env — ровно тот дрейф, против которого написан весь раздел про единственный источник. Роль обоих берёт `lib/env.ts`; `lib/auth/*` импортирует оттуда.

---

## Структура файлов

**Фаза 1 — приложение:**

| Файл | Ответственность |
|---|---|
| `lib/env-schema.ts` | Zod-схема окружения и чистый `parseEnv` |
| `lib/env.ts` | разбор реального `process.env`, падение при старте |
| `lib/db.ts` | единственная точка доступа к Prisma-клиенту |
| `lib/form.ts` | тип `FormState` для server actions |
| `lib/domain/money.ts` | целые копейки: формат и разбор ввода |
| `lib/domain/dates.ts` | показ дат в московской зоне |
| `lib/domain/expenses.ts` | чистый расчёт по образцовой фиче |
| `lib/domain/roles.ts` | список ролей — один источник для схем, форм и проверок |
| `lib/auth/password.ts` | scrypt-хэш и проверка |
| `lib/auth/token.ts` | подпись и проверка токена сессии |
| `lib/auth/cookie.ts` | установка и снятие куки |
| `lib/auth/session.ts` | `getSessionUser`, `requireUser`, `requireRole` |
| `lib/auth/rate-limit.ts` | счётчики неудачных входов |
| `lib/auth/audit.ts` | запись в журнал аудита |
| `proxy.ts` | быстрый гейт по подписи куки, без БД |
| `prisma/schema.prisma` | `User`, `AuditLog`, `Expense` |
| `app/login/` | вход |
| `app/users/` | учётные записи и роли (admin) |
| `app/audit/` | журнал аудита (admin) |
| `app/expenses/` | образцовая фича |
| `app/page.tsx` | главная: плашка окружения и рендер правил |
| `components/page-main.tsx` | ширина основного содержимого страницы |
| `components/env-badge.tsx` | плашка «локально / боевой контур» |
| `lib/build-info.ts` | чтение сведений о сборке в рантайме |
| `components/markdown-view.tsx` | показ markdown без внешней библиотеки |
| `scripts/build-info.mjs` | пишет `var/build-info.json` перед сборкой |
| `tests/e2e/db-url.ts` | единственное место, где решается база для e2e |

**Фаза 2 — правила и документы:** `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `CHECKLIST.md`, `README.md`, `ONBOARDING.md`, `.claude/skills/`, `.claude/settings.json`, `.mcp.json`.

**Фаза 3 — доставка:** `scripts/server/provision.sh`, `scripts/onboarding-check.mjs`, `.github/workflows/{ci,deploy,backup}.yml`, `docs/commands/*.md` и обёртки в `.claude/commands/` и `.cursor/commands/`.

---

## Плейсхолдер имени

Везде, где в шаблоне нужно имя приложения, стоит `apptemplate` (идентификаторы: имя пакета, имя БД, имя процесса pm2, имя куки) и `app-template` (человекочитаемое: заголовки, README). Шаг переименования при установке ищет ровно эти две строки.

---

# ФАЗА 1 — Приложение

Итог фазы: приложение поднимается локально, пускает по логину, разграничивает роли, пишет аудит, показывает образцовую фичу и главную страницу. Все проверки зелёные.

---

### Задача 1: Каркас проекта

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `next-env.d.ts`, `.nvmrc`, `.gitignore`, `.prettierrc`, `.prettierignore`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `postcss.config.mjs`

- [ ] **Шаг 1: `package.json`**

```json
{
  "name": "apptemplate",
  "version": "0.0.1",
  "type": "module",
  "private": true,
  "engines": { "node": ">=26" },
  "scripts": {
    "dev": "next dev",
    "prebuild": "node scripts/build-info.mjs",
    "build": "next build",
    "start": "next start -H 127.0.0.1",
    "lint": "eslint",
    "format": "prettier --write \"**/*.{ts,tsx}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx}\"",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "postinstall": "prisma generate"
  },
  "prisma": { "seed": "tsx prisma/seed.ts" },
  "dependencies": {
    "@base-ui/react": "^1.6.0",
    "@prisma/client": "^6.19.3",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "lucide-react": "^1.25.0",
    "next": "16.2.6",
    "next-themes": "^0.4.6",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "tailwind-merge": "^3.6.0",
    "tw-animate-css": "^1.4.0",
    "zod": "^4.1.12"
  },
  "devDependencies": {
    "@playwright/test": "^1.61.1",
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.2.6",
    "prettier": "^3.8.3",
    "prettier-plugin-tailwindcss": "^0.8.0",
    "prisma": "^6.19.3",
    "shadcn": "^4.13.1",
    "tailwindcss": "^4",
    "tsx": "^4.23.1",
    "typescript": "^5",
    "vitest": "^4.1.10"
  }
}
```

- [ ] **Шаг 2: Скопировать конфиги из `it.infrastructure` дословно**

Эти файлы в проекте-доноре уже настроены под тот же стек и не содержат имени проекта:

```bash
SRC=/Users/minas/projects/it.infrastructure
cp $SRC/tsconfig.json $SRC/next.config.ts $SRC/next-env.d.ts $SRC/.nvmrc \
   $SRC/.prettierrc $SRC/.prettierignore $SRC/postcss.config.mjs \
   $SRC/vitest.config.ts $SRC/playwright.config.ts $SRC/.gitignore .
```

Затем открыть `.gitignore` и убедиться, что в нём есть строки `.env`, `node_modules`, `.next`, `test-results`, `var/`. Отсутствующие — дописать.

- [ ] **Шаг 3: `eslint.config.mjs` с запретом хардкод-цветов**

Скопировать `eslint.config.mjs` из `finflow` — там уже есть правило `no-restricted-syntax` на raw-палитру, `#hex` и `oklch(…)`:

```bash
cp /Users/minas/projects/finflow/eslint.config.mjs .
```

- [ ] **Шаг 4: `tests/e2e/db-url.ts`**

`playwright.config.ts` из донора импортирует этот модуль — без него не пройдёт даже typecheck.

```bash
mkdir -p tests/e2e
cp /Users/minas/projects/it.infrastructure/tests/e2e/db-url.ts tests/e2e/db-url.ts
```

Открыть файл и заменить объяснения про разрушительные импорты панели `it.infrastructure` на общий текст: отдельная база нужна потому, что e2e создают и меняют данные, и делать это в рабочей базе нельзя. Логику не трогать.

- [ ] **Шаг 5: Установить зависимости**

Run: `npm install`
Expected: установка без ошибок; `postinstall` упадёт на `prisma generate`, потому что схемы ещё нет — это ожидаемо, схема появится в задаче 6.

- [ ] **Шаг 6: Коммит**

```bash
git add package.json package-lock.json tests/e2e/db-url.ts tsconfig.json next.config.ts next-env.d.ts .nvmrc .gitignore .prettierrc .prettierignore eslint.config.mjs vitest.config.ts playwright.config.ts postcss.config.mjs
git commit -m "chore: каркас проекта и конфигурация инструментов"
```

---

### Задача 2: Тема и примитивы shadcn

**Files:**
- Create: `components.json`, `app/globals.css`, `lib/utils.ts`, `components/ui/*`

- [ ] **Шаг 1: `components.json`**

Скопировать из `it.infrastructure` — стиль `base-mira`, базовый цвет `mist`, алиасы совпадают:

```bash
cp /Users/minas/projects/it.infrastructure/components.json .
```

- [ ] **Шаг 2: `app/globals.css` и `lib/utils.ts`**

```bash
mkdir -p app lib
cp /Users/minas/projects/it.infrastructure/app/globals.css app/globals.css
cp /Users/minas/projects/it.infrastructure/lib/utils.ts lib/utils.ts
```

- [ ] **Шаг 3: Поставить примитивы, которые понадобятся дальше**

Run:
```bash
npx shadcn@latest add button input label card table badge select
```
Expected: семь файлов появились в `components/ui/`, ошибок нет.

Набор ровно под будущие экраны: форма входа, форма и таблица пользователей,
таблица журнала, форма и сводка образцовой фичи. `dialog` не ставим —
подтверждающих модалок в плане нет. `sonner` не ставим сознательно: тост —
это второй канал обратной связи формы, а в правилах записан один,
`FormState` через `useActionState`. Шаблон учит примером, и два способа
сказать «ошибка» в нём хуже, чем один.

- [ ] **Шаг 4: Проверка**

Run: `npm run typecheck`
Expected: PASS

- [ ] **Шаг 5: Коммит**

```bash
git add components.json app/globals.css lib/utils.ts components/ui
git commit -m "feat: тема и примитивы shadcn"
```

---

### Задача 3: `lib/env.ts` — переменные окружения через Zod

Приложение обязано падать при старте и называть недостающую переменную, а не отдавать 500 на третьем экране.

**Files:**
- Create: `lib/env-schema.ts`, `lib/env-schema.test.ts`, `lib/env.ts`, `.env.example`

Два модуля, а не один, по одной причине: `parseEnv` — чистая функция, а
`env` — её вызов на реальном окружении, то есть побочный эффект при импорте.
Держать их вместе значит требовать боевой `DATABASE_URL` для того, чтобы
проверить разбор строки. Тест, которому нужна настроенная машина, — уже не
unit-тест, и падает он не там, где сломано.

- `lib/env-schema.ts` — схема и `parseEnv`. Ничего не читает, ничего не
  запускает. Его и проверяют тесты.
- `lib/env.ts` — единственное место, где читается `process.env`. Правило
  «`process.env` в остальных модулях запрещён» относится к нему.

- [ ] **Шаг 1: Написать падающий тест**

`lib/env-schema.test.ts`:

```ts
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

  it("отклоняет строку подключения, не похожую на postgresql", () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: "мойбоженька" })).toThrow(
      /DATABASE_URL/
    )
  })
})
```

- [ ] **Шаг 2: Убедиться, что тест падает**

Run: `npx vitest run lib/env-schema.test.ts`
Expected: FAIL, `Cannot find module './env-schema'`

- [ ] **Шаг 3: Реализация схемы**

`lib/env-schema.ts`:

```ts
import { z } from "zod"

// Значений по умолчанию нет почти нигде намеренно: молча подставленный
// секрет на новом контуре — это боевая система с общеизвестной подписью.

// Строковый boolean: в .env всё строки. Именно "true"/"false", а не 1/0 и
// не yes/no — сообщение об ошибке обязано это сказать, иначе человек будет
// перебирать написания.
const boolean = z
  .enum(["true", "false"], 'допустимо только "true" или "false"')
  .transform((v) => v === "true")

const schema = z
  .object({
    DATABASE_URL: z
      .string("не задана")
      .min(1, "не может быть пустой")
      .regex(/^postgres(ql)?:\/\//, "должна начинаться с postgresql://"),
    APP_ENV: z
      .enum(["local", "production"], "допустимо только local или production")
      .default("local"),
    APP_AUTH_SECRET: z
      .string("не задана")
      .min(32, "нужна строка не короче 32 символов"),
    COOKIE_SECURE: boolean.default(false),
    // База для e2e. Отдельная намеренно: тесты создают и меняют данные,
    // и делать это в рабочей базе нельзя.
    DATABASE_URL_E2E: z.string().optional(),
    APP_BOOTSTRAP_LOGIN: z.string().optional(),
    // Первая учётная запись — сразу admin. Слабый пароль здесь означает
    // боевой контур с администратором, которого подберут за минуту, и
    // проверить это некому: bootstrap срабатывает молча при первом входе.
    APP_BOOTSTRAP_PASSWORD: z
      .string()
      .min(8, "нужен пароль не короче 8 символов")
      .refine((v) => !/^\d+$/.test(v), "пароль из одних цифр не годится")
      .optional(),
    APP_BOOTSTRAP_NAME: z.string().optional(),
  })
  .refine((e) => e.APP_ENV !== "production" || e.COOKIE_SECURE, {
    path: ["COOKIE_SECURE"],
    message:
      "на боевом контуре кука сессии обязана быть Secure: контур под HTTPS",
  })

export type Env = z.infer<typeof schema>

export function parseEnv(source: Record<string, string | undefined>): Env {
  const parsed = schema.safeParse(source)
  if (parsed.success) return parsed.data
  const lines = parsed.error.issues.map(
    (i) => `  ${i.path.join(".") || "(корень)"}: ${i.message}`
  )
  throw new Error(
    `Переменные окружения заданы неверно:\n${lines.join("\n")}\n` +
      `Проверь .env — образец лежит в .env.example.`
  )
}
```

- [ ] **Шаг 4: Реализация экземпляра**

`lib/env.ts`:

```ts
import { parseEnv } from "./env-schema"

export type { Env } from "./env-schema"

// Next грузит .env сам, а standalone-скрипты под tsx (prisma/seed.ts) — нет.
// Без этой строки сид падал бы с сообщением «проверь .env» при совершенно
// исправном .env: файл на месте, просто не загружен в process.env.
// Уже установленные переменные не перезаписываются, поэтому в CI, где .env
// нет вовсе, значения из окружения workflow остаются в силе.
try {
  process.loadEnvFile()
} catch {
  // Файла нет — это норма в CI и на сервере, где переменные заданы иначе.
}

/**
 * Окружение приложения. Разбирается при импорте намеренно: приложение с
 * недостающей переменной обязано не подняться совсем и сказать, чего не
 * хватает, — а не отдать 500 на третьем экране, когда до неё дойдёт дело.
 *
 * Это единственное место в коде приложения, где читается process.env.
 */
export const env = parseEnv(process.env)
```

- [ ] **Шаг 5: Убедиться, что тесты проходят**

Run: `npx vitest run lib/env-schema.test.ts`
Expected: PASS, 10 тестов. Тесту не нужны никакие переменные окружения —
он проверяет чистую функцию.

- [ ] **Шаг 6: `.env.example`**

```bash
# Локальная база разработки (настраивается при onboarding).
# ВАЖНО: Prisma требует явного пользователя в URL — в отличие от psql,
# она НЕ подставляет пользователя ОС автоматически.
DATABASE_URL="postgresql://<пользователь-ОС>@localhost:5432/apptemplate_dev"

# Отдельная база для e2e. Завести: createdb apptemplate_e2e
DATABASE_URL_E2E="postgresql://<пользователь-ОС>@localhost:5432/apptemplate_e2e"

# Где выполняется приложение: local | production.
# От этого зависят плашка на главной и наполнение сида демо-данными.
APP_ENV="local"

# Ключ подписи сессий, не короче 32 символов. Свой на каждом контуре.
# Сгенерировать: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
APP_AUTH_SECRET=""

# Secure-кука. На боевом контуре обязательно true (контур под HTTPS),
# локально false — по HTTP браузер Secure-куку отбрасывает.
COOKIE_SECURE="false"

# Ленивый bootstrap первой учётной записи: работает только при пустой
# таблице пользователей. После первого входа значения можно убрать.
# Пароль — не короче 8 символов и не из одних цифр: эта учётка сразу admin,
# и проверять её силу больше некому.
APP_BOOTSTRAP_LOGIN="owner"
APP_BOOTSTRAP_PASSWORD=""
APP_BOOTSTRAP_NAME="Владелец"
```

- [ ] **Шаг 7: Коммит**

```bash
git add lib/env-schema.ts lib/env-schema.test.ts lib/env.ts .env.example
git commit -m "feat: валидация переменных окружения через Zod"
```

---

### Задача 4: `lib/domain/money.ts` — деньги целыми копейками

**Files:**
- Create: `lib/domain/money.ts`, `lib/domain/money.test.ts`

- [ ] **Шаг 1: Написать падающий тест**

`lib/domain/money.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { MAX_AMOUNT_MINOR, formatMoney, parseMoneyToMinor } from "./money"

// Неразрывные пробелы записаны escape-последовательностью намеренно.
// Внутри строки они неотличимы от обычных, и разница вылезала бы падением
// теста, которое чинят «на глаз» — заменой на обычный пробел. После такой
// починки число разъезжается по строкам при переносе: «1» в конце одной,
// «234,56 ₽» в начале следующей.
const NB = "\u00A0"

describe("formatMoney", () => {
  it("показывает копейки всегда", () => {
    expect(formatMoney(123456)).toBe(`1${NB}234,56${NB}₽`)
    expect(formatMoney(100)).toBe(`1,00${NB}₽`)
  })

  it("разделяет разряды неразрывным пробелом, а не обычным", () => {
    expect(formatMoney(123456)).not.toContain(" ")
  })

  it("показывает ноль", () => {
    expect(formatMoney(0)).toBe(`0,00${NB}₽`)
  })

  it("показывает отрицательные", () => {
    expect(formatMoney(-4550)).toBe(`-45,50${NB}₽`)
  })

  it("группирует разряды в больших суммах", () => {
    expect(formatMoney(123456789)).toBe(`1${NB}234${NB}567,89${NB}₽`)
  })

  it("группирует разряды и у отрицательных", () => {
    expect(formatMoney(-123456789)).toBe(`-1${NB}234${NB}567,89${NB}₽`)
  })

  // Модуль существует ради того, чтобы деньги не касались float. Без этой
  // проверки formatMoney(100.9) вернул бы «1,0.9000000000000057 ₽» — мусор
  // в таблице вместо ошибки в момент, когда его создали.
  it("отказывается форматировать нецелое, а не показывает мусор", () => {
    expect(() => formatMoney(12.5)).toThrow(/целые копейки/)
    expect(() => formatMoney(100.9)).toThrow(/целые копейки/)
    expect(() => formatMoney(NaN)).toThrow(/целые копейки/)
    expect(() => formatMoney(Infinity)).toThrow(/целые копейки/)
  })
})

describe("parseMoneyToMinor", () => {
  it("читает запятую и точку", () => {
    expect(parseMoneyToMinor("12,34")).toBe(1234)
    expect(parseMoneyToMinor("12.34")).toBe(1234)
  })

  it("читает целое", () => {
    expect(parseMoneyToMinor("500")).toBe(50000)
  })

  it("терпит и обычные, и неразрывные пробелы разрядов", () => {
    expect(parseMoneyToMinor("1 234,56")).toBe(123456)
    expect(parseMoneyToMinor(`1${NB}234,56`)).toBe(123456)
  })

  it("читает то, что вернул formatMoney, без знака валюты", () => {
    const shown = formatMoney(123456).replace(`${NB}₽`, "")
    expect(parseMoneyToMinor(shown)).toBe(123456)
  })

  it("дополняет одну цифру после разделителя до копеек", () => {
    expect(parseMoneyToMinor("12,3")).toBe(1230)
  })

  it("отказывается от мусора", () => {
    expect(parseMoneyToMinor("")).toBeNull()
    expect(parseMoneyToMinor("много")).toBeNull()
    expect(parseMoneyToMinor("12,345")).toBeNull()
  })

  it("не принимает ведущий плюс", () => {
    expect(parseMoneyToMinor("+12,34")).toBeNull()
  })

  it("не принимает несколько разделителей", () => {
    expect(parseMoneyToMinor("1.234,56")).toBeNull()
    expect(parseMoneyToMinor("12,34,56")).toBeNull()
  })

  // Разбор сам границу не проверяет — это дело того, кто пишет в базу.
  // Тест фиксирует, что предел не разъехался со значением int4.
  it("разбирает предельную для колонки Int сумму без потерь", () => {
    expect(parseMoneyToMinor("21474836,47")).toBe(MAX_AMOUNT_MINOR)
  })
})
```

- [ ] **Шаг 2: Убедиться, что тест падает**

Run: `npx vitest run lib/domain/money.test.ts`
Expected: FAIL, `Failed to resolve import "./money"`

- [ ] **Шаг 3: Реализация**

`lib/domain/money.ts`:

```ts
// Деньги в проекте — всегда целые копейки. Float для денег запрещён:
// 0.1 + 0.2 в двоичной дроби не равно 0.3, и расхождение копится по строкам.

/**
 * Предел суммы, которую можно положить в колонку типа Int: PostgreSQL int4,
 * 2 147 483 647 копеек — примерно 21,47 млн ₽.
 *
 * Модуль сам ничего не отвергает по этой границе: разбор строки и правила
 * хранения — разные вещи, и функция разбора не должна знать про схему базы.
 * Константа живёт здесь, чтобы проверку не пришлось писать числом в каждом
 * server action, где её однажды напишут неправильно.
 */
export const MAX_AMOUNT_MINOR = 2_147_483_647

/**
 * Показ суммы в копейках: 123456 → «1 234,56 ₽» с неразрывными пробелами.
 *
 * Бросает на нецелом входе намеренно. Это не пользовательский ввод — для
 * него есть parseMoneyToMinor, — а ошибка в коде: где-то деньги посчитали
 * в рублях с дробью. Без проверки двоичная дробь утекает прямо в таблицу:
 * formatMoney(100.9) дал бы «1,0.9000000000000057 ₽», и заметили бы это
 * не скоро. Громкое падение в момент ошибки дешевле тихого мусора в отчёте.
 */
export function formatMoney(amountMinor: number): string {
  if (!Number.isInteger(amountMinor)) {
    throw new Error(
      `formatMoney ожидает целые копейки, получено ${amountMinor}. ` +
        `Пользовательский ввод разбирай через parseMoneyToMinor.`
    )
  }
  const sign = amountMinor < 0 ? "-" : ""
  const abs = Math.abs(amountMinor)
  const rubles = Math.trunc(abs / 100)
  const kopecks = abs % 100
  // Неразрывный пробел, а не обычный: иначе «1» и «234,56 ₽» разъедутся
  // по разным строкам при переносе. Записан escape-последовательностью —
  // невидимый символ в исходнике однажды заменят на обычный, не заметив.
  const NB = "\u00A0"
  // Вставляет разделитель перед каждой группой из трёх цифр, считая справа,
  // и никогда в начале числа: \B запрещает границу слова, а lookahead
  // требует, чтобы дальше шло кратное трём количество цифр.
  const grouped = rubles.toString().replace(/\B(?=(\d{3})+(?!\d))/g, NB)
  return `${sign}${grouped},${kopecks.toString().padStart(2, "0")}${NB}₽`
}

/**
 * Разбор пользовательского ввода в копейки. null — ввод не деньги;
 * вызывающий показывает ошибку формы, а не подставляет ноль.
 */
export function parseMoneyToMinor(input: string): number | null {
  // \s в JavaScript покрывает и неразрывный пробел, и узкий неразрывный —
  // отдельно их перечислять не нужно.
  const cleaned = input.replace(/\s/g, "").replace(",", ".")
  if (cleaned === "") return null
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned)
  if (!match) return null
  const [, sign, whole, frac = ""] = match
  const kopecks = Number(frac.padEnd(2, "0"))
  const value = Number(whole) * 100 + kopecks
  return sign === "-" ? -value : value
}
```

- [ ] **Шаг 4: Убедиться, что тесты проходят**

Run: `npx vitest run lib/domain/money.test.ts`
Expected: PASS, 16 тестов

- [ ] **Шаг 5: Коммит**

```bash
git add lib/domain/money.ts lib/domain/money.test.ts
git commit -m "feat: модуль денег в целых копейках"
```

---

### Задача 5: `lib/domain/dates.ts` — даты в московской зоне

**Files:**
- Create: `lib/domain/dates.ts`, `lib/domain/dates.test.ts`

- [ ] **Шаг 1: Написать падающий тест**

`lib/domain/dates.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import {
  formatDate,
  formatDateTime,
  MOSCOW_TZ,
  parseDateInputValue,
  toDateInputValue,
} from "./dates"

// 2026-08-26T21:30:00Z — это 27 августа 00:30 по Москве.
// Тест намеренно берёт момент, где московская дата отличается от UTC:
// на любом другом браузер и сервер совпали бы, и ошибка зоны прошла бы мимо.
const late = new Date("2026-08-26T21:30:00.000Z")

// 2025-12-31T21:30:00Z — это 1 января 2026 года 00:30 по Москве.
// Здесь переезжают разом день, месяц и год: ошибка в сборке даты по частям
// на любом другом моменте выглядела бы правильной.
const newYear = new Date("2025-12-31T21:30:00.000Z")

describe("formatDate", () => {
  it("показывает московскую дату, а не UTC", () => {
    expect(formatDate(late)).toBe("27.08.2026")
  })

  it("переводит год на границе Нового года по Москве", () => {
    expect(formatDate(newYear)).toBe("01.01.2026")
    expect(toDateInputValue(newYear)).toBe("2026-01-01")
  })
})

describe("formatDateTime", () => {
  it("показывает московские дату и время", () => {
    expect(formatDateTime(late)).toBe("27.08.2026, 00:30")
  })
})

describe("toDateInputValue", () => {
  it("отдаёт московскую дату для <input type=date>", () => {
    expect(toDateInputValue(late)).toBe("2026-08-27")
  })

  // <input type="date"> при неверном формате молча показывает пустое поле.
  // Тест ловит это здесь, а не в браузере через две задачи.
  it("отдаёт ровно тот формат, который принимает поле ввода", () => {
    expect(toDateInputValue(late)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(toDateInputValue(newYear)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe("parseDateInputValue", () => {
  it("читает то, что отдал toDateInputValue", () => {
    const back = parseDateInputValue(toDateInputValue(late))
    expect(back).not.toBeNull()
    expect(toDateInputValue(back!)).toBe("2026-08-27")
  })

  // 31 февраля движок не бракует, а тихо переносит на 3 марта. Без сверки
  // обратным форматированием в базу легла бы дата, которую не вводили.
  it("отклоняет несуществующую дату, а не переносит её молча", () => {
    expect(parseDateInputValue("2026-02-31")).toBeNull()
    expect(parseDateInputValue("2026-13-01")).toBeNull()
  })

  it("отклоняет мусор и неполный формат", () => {
    expect(parseDateInputValue("")).toBeNull()
    expect(parseDateInputValue("не дата")).toBeNull()
    expect(parseDateInputValue("2026-8-7")).toBeNull()
  })

  it("держит день при показе по Москве, а не съезжает на сутки", () => {
    expect(toDateInputValue(parseDateInputValue("2026-01-01")!)).toBe(
      "2026-01-01"
    )
    expect(formatDate(parseDateInputValue("2026-01-01")!)).toBe("01.01.2026")
  })
})

// Контракт на громкий отказ: Intl бросает на невалидной дате, а не
// возвращает строку «Invalid Date». Тест фиксирует это на случай, если
// форматирование однажды перепишут.
describe("невалидная дата", () => {
  it("роняет форматирование, а не показывает мусор", () => {
    const bad = new Date("не дата")
    expect(() => formatDate(bad)).toThrow()
    expect(() => formatDateTime(bad)).toThrow()
    expect(() => toDateInputValue(bad)).toThrow()
  })
})

describe("MOSCOW_TZ", () => {
  it("названа зоной, а не смещением: смещение однажды меняли", () => {
    expect(MOSCOW_TZ).toBe("Europe/Moscow")
  })
})
```

- [ ] **Шаг 2: Убедиться, что тест падает**

Run: `npx vitest run lib/domain/dates.test.ts`
Expected: FAIL, `Failed to resolve import "./dates"`

- [ ] **Шаг 3: Реализация**

`lib/domain/dates.ts`:

```ts
// Зона, а не смещение: у Москвы смещение уже меняли, и +03:00 в коде
// однажды станет неправдой. Intl знает актуальные правила зоны.
export const MOSCOW_TZ = "Europe/Moscow"

const dateFmt = new Intl.DateTimeFormat("ru-RU", {
  timeZone: MOSCOW_TZ,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

const dateTimeFmt = new Intl.DateTimeFormat("ru-RU", {
  timeZone: MOSCOW_TZ,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

// Локаль здесь не важна: значение собирается из частей, а не из её вывода.
const isoFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: MOSCOW_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** «27.08.2026» по московскому времени. */
export function formatDate(value: Date): string {
  return dateFmt.format(value)
}

/** «27.08.2026, 00:30» по московскому времени. */
export function formatDateTime(value: Date): string {
  return dateTimeFmt.format(value)
}

/**
 * «2026-08-27» — значение для <input type="date">, тоже по Москве.
 *
 * Собирается из частей, а не из отформатированной строки. Приём «взять
 * локаль en-CA, она выдаёт ISO» держится на совпадении: формат локали —
 * не контракт, и однажды он поменяется. Цена ошибки тут выше обычной:
 * <input type="date"> при неверном формате не ругается, а молча показывает
 * пустое поле — искать причину будут в базе и в server action, а не здесь.
 */
export function toDateInputValue(value: Date): string {
  const parts = isoFmt.formatToParts(value)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}`
}

/**
 * Обратный разбор: «2026-08-27» из <input type="date"> → Date.
 * null — строка не дата; вызывающий показывает ошибку формы.
 *
 * Момент берётся в полдень UTC, а не в полночь. Дата из поля — это
 * московский день, и полночь по Москве в UTC уехала бы на предыдущие сутки.
 * Полдень отстоит от обеих границ на двенадцать часов, и сдвиг зоны на три
 * часа его через сутки не перебросит.
 *
 * Проверка обратным форматированием — не перестраховка: «2026-02-31»
 * движок не бракует, а молча превращает в 3 марта. Без сверки в базу легла
 * бы дата, которую никто не вводил, и заметить это было бы нечем.
 */
export function parseDateInputValue(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T12:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return null
  return toDateInputValue(date) === value ? date : null
}
```

- [ ] **Шаг 4: Убедиться, что тесты проходят**

Run: `npx vitest run lib/domain/dates.test.ts`
Expected: PASS, 11 тестов

- [ ] **Шаг 5: Коммит**

```bash
git add lib/domain/dates.ts lib/domain/dates.test.ts
git commit -m "feat: модуль дат в московской зоне"
```

---

### Задача 6: Схема данных и точка доступа к Prisma

**Files:**
- Create: `prisma/schema.prisma`, `lib/db.ts`, `lib/form.ts`
- Create: `prisma/migrations/` (генерируется)

- [ ] **Шаг 1: `prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  viewer
  editor
  admin
}

enum UserStatus {
  active
  disabled
}

// Учётные записи приложения. Вход только собственный: basic auth нет.
model User {
  id                String     @id @default(cuid())
  login             String     @unique
  name              String
  role              Role
  // scrypt$<N>$<salt_hex>$<hash_hex>; null = вход невозможен
  passwordHash      String?
  // Отключение учётной записи: вход закрыт, данные и журнал остаются.
  // Удаления пользователей в приложении нет намеренно — удалённый автор
  // записи в журнале аудита превратил бы историю в набор осиротевших строк.
  status            UserStatus @default(active)
  lastLoginAt       DateTime?  @db.Timestamptz(3)
  createdAt         DateTime   @default(now()) @db.Timestamptz(3)
  // Сессии, выданные раньше этой отметки, недействительны. null = не отзывались.
  sessionsValidFrom DateTime?  @db.Timestamptz(3)

  @@map("users")
}

// Журнал аудита: пишется при каждой мутации данных.
model AuditLog {
  id       String   @id @default(cuid())
  ts       DateTime @default(now()) @db.Timestamptz(3)
  // Логин строкой, а не связь с User: журнал обязан пережить учётную запись.
  // Это работает, пока логин не переименовывают и учётки не удаляют —
  // ни того, ни другого в приложении нет. Появится переименование логина —
  // journal разъедется с реальностью, и это надо будет решать здесь.
  actor    String
  action   String
  entity   String
  entityId String
  detail   String   @default("")

  @@index([ts])
  @@map("audit_log")
}

// ОБРАЗЕЦ. Показывает все паттерны проекта разом: server action с FormState
// и Zod, деньги целыми копейками, даты Timestamptz, проверку роли, аудит,
// чистый расчёт в lib/domain. Удаляется, когда появляется первая настоящая
// фича — строка в CHECKLIST.md об этом говорит.
model Expense {
  id          String   @id @default(cuid())
  date        DateTime @db.Timestamptz(3)
  title       String
  amountMinor Int
  // Строка, а не enum базы: список категорий живёт в lib/domain/expenses.ts
  // и проверяется схемой Zod на записи. Синхронизация только ручная —
  // переименуют категорию в коде, старые строки останутся с прежней.
  category    String
  createdAt   DateTime @default(now()) @db.Timestamptz(3)

  @@index([date])
  @@map("expenses")
}
```

- [ ] **Шаг 2: `lib/db.ts`**

```ts
import { PrismaClient } from "@prisma/client"

// Единственная точка доступа к Prisma в коде приложения. Standalone-скрипты
// вроде prisma/seed.ts — допустимое исключение.
//
// Клиент кладётся на globalThis: в dev Next перезагружает модули на каждой
// правке, и без этого пул соединений рос бы до отказа базы.
//
// NODE_ENV читается здесь напрямую, а не через lib/env.ts, и это
// единственное разрешённое исключение из правила о единственной точке.
// Причина: NODE_ENV задаёт инструмент сборки, а не .env. В схему
// конфигурации он не входит — там переменные, которые заполняет человек.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
```

- [ ] **Шаг 3: `lib/form.ts`**

```ts
/**
 * Ответ server action. Ожидаемые ошибки (валидация, отказ по правилу)
 * возвращаются здесь, а не бросаются: форма показывает их через
 * useActionState. Бросать — только для неожиданных сбоев, их ловит
 * app/error.tsx.
 */
export type FormState = {
  error?: string
  success?: string
  /**
   * Что человек ввёл. Возвращается вместе с ошибкой, чтобы форма показала
   * это снова: React сбрасывает неконтролируемые поля после выполнения
   * server action независимо от исхода, и без этого при каждой опечатке
   * пришлось бы перенабирать всю форму заново.
   */
  values?: Record<string, string>
} | null
```

- [ ] **Шаг 4: Создать локальную базу и применить миграцию**

```bash
createdb apptemplate_dev
cp .env.example .env
# в .env подставить DATABASE_URL под своего пользователя ОС
# и APP_AUTH_SECRET: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npx prisma migrate dev --name init
```
Expected: миграция создана и применена, `prisma generate` отработал.

- [ ] **Шаг 5: Проверка**

Run: `npm run typecheck`
Expected: PASS

- [ ] **Шаг 6: Коммит**

```bash
git add prisma lib/db.ts lib/form.ts
git commit -m "feat: схема данных, точка доступа к Prisma, тип FormState"
```

---

### Задача 7: Пароли, токен, кука, ограничение попыток

Четыре модуля переносятся из `it.infrastructure` дословно — они уже без внешних зависимостей и покрыты тестами. Менять в них нужно ровно одно: имя куки.

**Files:**
- Create: `lib/auth/password.ts`, `lib/auth/password.test.ts`, `lib/auth/token.ts`, `lib/auth/token.test.ts`, `lib/auth/cookie.ts`, `lib/auth/rate-limit.ts`, `lib/auth/rate-limit.test.ts`

- [ ] **Шаг 1: Скопировать модули и их тесты**

```bash
SRC=/Users/minas/projects/it.infrastructure/lib/auth
mkdir -p lib/auth
cp $SRC/password.ts $SRC/password.test.ts \
   $SRC/token.ts $SRC/token.test.ts \
   $SRC/cookie.ts \
   $SRC/rate-limit.ts $SRC/rate-limit.test.ts lib/auth/
```

- [ ] **Шаг 2: Переименовать куку**

В `lib/auth/token.ts` заменить значение константы:

```ts
export const AUTH_COOKIE = "apptemplate_session"
```

Имя куки — один из идентификаторов, которые ищет шаг переименования при установке. Оставить `it_session` нельзя: два приложения на одном домене второго уровня перетирали бы друг другу сессию.

- [ ] **Шаг 3: Перевести `cookie.ts` на `lib/env.ts`**

`lib/auth/cookie.ts` в доноре держит `secure: true` захардкоженным — у него
оба контура давно под HTTPS, и переменной там нет вовсе. Шаблону так нельзя:
локально контур работает по HTTP, а браузер Secure-куку по HTTP отбрасывает
молча — вход просто не работал бы, не сообщая почему.

Заменить на импорт из проверенной схемы:

```ts
import { env } from "@/lib/env"
```

и использовать `env.COOKIE_SECURE`. Схема уже требует `true` на боевом
контуре и по умолчанию держит `false` локально, так что решение принято
один раз и в одном месте.

- [ ] **Шаг 4: Прогнать перенесённые тесты**

Run: `npx vitest run lib/auth`
Expected: PASS — тесты паролей, токена и ограничения попыток

- [ ] **Шаг 5: Коммит**

```bash
git add lib/auth
git commit -m "feat: пароли, токен сессии, кука и ограничение попыток входа"
```

---

### Задача 8: Сессия, аудит, гейт

**Files:**
- Create: `lib/domain/roles.ts`, `lib/auth/session.ts`, `lib/auth/audit.ts`, `proxy.ts`

- [ ] **Шаг 1: `lib/domain/roles.ts`**

Список ролей иначе повторился бы в четырёх местах: схеме Prisma, ранге прав
здесь, схемах Zod и двух формах. Схему Prisma синхронизировать нечем — она
на своём языке; остальное берёт значения отсюда.

```ts
/** Роли по возрастанию прав. Порядок значим: по нему сравниваются права. */
export const ROLES = ["viewer", "editor", "admin"] as const

export type RoleName = (typeof ROLES)[number]
```

- [ ] **Шаг 2: `lib/auth/session.ts`**

```ts
import { cache } from "react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import type { Role } from "@prisma/client"
import { prisma } from "@/lib/db"
import { env } from "@/lib/env"
import { AUTH_COOKIE, verifySessionToken } from "@/lib/auth/token"
import { ROLES, type RoleName } from "@/lib/domain/roles"

export interface SessionUser {
  id: string
  login: string
  name: string
  role: Role
}

// Ранг ролей — порядок в ROLES. Сравнение по индексу, а не по строке:
// «больше прав» иначе пришлось бы выражать заново в каждой проверке.
//
// Аннотации типа здесь намеренно нет: выведенный литеральный тип заставляет
// компилятор ругаться, если в схему добавят роль, а в ROLES забудут. С
// аннотацией readonly string[] эта проверка гаснет.
const RANK = ROLES

/**
 * Пользователь текущей сессии или null. cache() держит один запрос к базе
 * на весь рендер: страница и её server actions спрашивают многократно.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(AUTH_COOKIE)?.value
  const claims = verifySessionToken(token, env.APP_AUTH_SECRET)
  if (!claims) return null

  // Токен несёт логин, а не идентификатор: роль и статус читаются из БД
  // на каждом запросе, поэтому смена роли и отключение действуют сразу.
  const user = await prisma.user.findUnique({ where: { login: claims.login } })
  if (!user || user.status !== "active") return null

  // Отзыв сессий: подпись у отозванной куки остаётся верной, поэтому
  // проверка обязана быть здесь, а не в гейте.
  //
  // issuedAt уже в миллисекундах — умножать не на что. Лишнее ×1000 сделало
  // бы условие невыполнимым при любых данных, и отключение учётной записи
  // перестало бы выгонять, продолжая выглядеть сделанным.
  if (
    user.sessionsValidFrom &&
    claims.issuedAt < user.sessionsValidFrom.getTime()
  ) {
    return null
  }

  return { id: user.id, login: user.login, name: user.name, role: user.role }
})

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) redirect("/login")
  return user
}

export async function requireRole(min: RoleName): Promise<SessionUser> {
  const user = await requireUser()
  const need = RANK.indexOf(min)
  const has = RANK.indexOf(user.role)

  // Неизвестная роль — отказ, а не пропуск. Без этой проверки indexOf вернул
  // бы -1, и условие «has < -1» оказалось бы ложным для любой существующей
  // роли: разграничение пустило бы каждого вместо того, чтобы не пустить
  // никого. Ошибка настройки обязана закрывать доступ, а не открывать.
  if (need < 0 || has < 0 || has < need) {
    // В журнал аудита не пишем — там мутации данных, а это отказ. Но в
    // серверный лог попасть обязано: иначе о попытках обойти права не
    // узнает никто, а посмотреть их можно только командой /logs.
    console.warn(
      `доступ отклонён: ${user.login} (${user.role}) требовалось ${min}`
    )
    redirect("/")
  }
  return user
}
```

Сигнатуры сверены с реальным `lib/auth/token.ts` после задачи 7:
`SessionClaims` — это `{ login: string; rescue: boolean; issuedAt: number }`,
где `issuedAt` в миллисекундах. Полей `sub` и `iat` там нет.

- [ ] **Шаг 3: `lib/auth/audit.ts`**

```ts
import { prisma } from "@/lib/db"

/**
 * Запись в журнал аудита. Сбой аудита не роняет основное действие, но
 * попадает в серверный лог: потерять запись в журнале лучше, чем
 * отменить уже выполненную мутацию.
 *
 * Секреты, пароли и токены в detail не пишутся никогда.
 */
export async function writeAudit(
  actor: string,
  action: string,
  entity: string,
  entityId: string,
  detail = ""
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: { actor, action, entity, entityId, detail },
    })
  } catch (e) {
    console.error("audit: запись не удалась", e)
  }
}
```

- [ ] **Шаг 4: `proxy.ts`**

```ts
import { NextResponse, type NextRequest } from "next/server"
import { env } from "@/lib/env"
import { AUTH_COOKIE, verifySessionToken } from "@/lib/auth/token"

// Быстрый гейт: только подпись и срок куки, без БД. Блокировку, роль и отзыв
// сессии проверяет слой страниц через requireUser.
//
// Обратной проверки «залогиненного не пускать на /login» здесь нет намеренно:
// подпись живёт и у отозванной сессии, и гейт отправлял бы её на «/», откуда
// страница гнала бы обратно — петля редиректов.
export function proxy(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value
  const valid = verifySessionToken(token, env.APP_AUTH_SECRET) !== null
  const isLogin = request.nextUrl.pathname === "/login"
  if (!valid && !isLogin) {
    return NextResponse.redirect(new URL("/login", request.url))
  }
  return NextResponse.next()
}

export const config = {
  // Всё, кроме служебного (_next) и статики с известным расширением.
  //
  // Расширения перечислены явно, а не «любой путь с точкой». Общее правило
  // выводило бы из-под гейта каждый маршрут, где точка попала в сегмент —
  // дробный идентификатор, версия, слаг с точкой, — и такой маршрут остался
  // бы защищён только тем, что страница не забыла позвать requireUser.
  matcher: [
    "/((?!_next|.*\\.(?:ico|png|jpg|jpeg|gif|svg|webp|css|js|map|txt|woff2?)$).*)",
  ],
}
```

- [ ] **Шаг 5: Проверка**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Шаг 6: Коммит**

```bash
git add lib/domain/roles.ts lib/auth/session.ts lib/auth/audit.ts proxy.ts
git commit -m "feat: сессия, журнал аудита и гейт неавторизованных"
```

---

### Задача 9: Оболочка приложения

**Files:**
- Create: `scripts/build-info.mjs`, `app/layout.tsx`, `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`, `components/page-main.tsx`, `components/site-nav.tsx`, `components/theme-provider.tsx`, `app/login/actions.ts`

`app/login/actions.ts` заводится здесь с одним экшеном `logout`: его
импортирует `components/site-nav.tsx`, и без него не собирается ничего.
Задача 10 дополнит файл входом, сохранив `logout` без изменений.

```ts
"use server"

import { redirect } from "next/navigation"
import { clearSessionCookie } from "@/lib/auth/cookie"

export async function logout(): Promise<void> {
  await clearSessionCookie()
  redirect("/login")
}
```

- [ ] **Шаг 1: `scripts/build-info.mjs`**

```js
import { execSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"

// Запускается в prebuild. Пишет то, что известно только в момент сборки:
// какой коммит собран и когда. В рантайме к git не обращаемся — на сервере
// сборка и запуск разнесены, и git там может быть недоступен процессу.

function shortSha() {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim()
  } catch {
    return "unknown"
  }
}

mkdirSync("var", { recursive: true })
writeFileSync(
  "var/build-info.json",
  JSON.stringify({ commit: shortSha(), builtAt: new Date().toISOString() }, null, 2)
)
console.log("build-info: записан var/build-info.json")
```

Скрипт создаётся здесь, а не в задаче 15, где он понадобится по смыслу:
`prebuild` в `package.json` ссылается на него с задачи 1, и до его появления
`npm run build` падает с `MODULE_NOT_FOUND`. Сборка нужна раньше — начиная
с этой задачи в приложении появляются страницы.

- [ ] **Шаг 2: `components/page-main.tsx`**

```tsx
import { cn } from "@/lib/utils"

/**
 * Ширина основного содержимого страницы задаётся здесь и только здесь.
 * Свой <main> в разделах не заводится: иначе ширина разъедется по страницам,
 * и выравнивать её придётся вручную на каждой.
 */
export function PageMain({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <main className={cn("mx-auto w-full max-w-6xl px-4 py-8", className)}>
      {children}
    </main>
  )
}
```

- [ ] **Шаг 3: `components/theme-provider.tsx`**

```tsx
"use client"

import { ThemeProvider as NextThemesProvider } from "next-themes"

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem>
      {children}
    </NextThemesProvider>
  )
}
```

- [ ] **Шаг 4: `components/site-nav.tsx`**

```tsx
import Link from "next/link"
import type { SessionUser } from "@/lib/auth/session"
import { logout } from "@/app/login/actions"

const LINKS = [
  { href: "/", label: "Главная", min: "viewer" },
  { href: "/expenses", label: "Расходы", min: "viewer" },
  { href: "/users", label: "Пользователи", min: "admin" },
  { href: "/audit", label: "Журнал", min: "admin" },
] as const

export function SiteNav({ user }: { user: SessionUser }) {
  const visible = LINKS.filter(
    (l) => l.min !== "admin" || user.role === "admin"
  )
  return (
    <header className="border-b border-border">
      <nav className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
        {visible.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            {l.label}
          </Link>
        ))}
        <span className="ml-auto text-sm text-muted-foreground">
          {user.name}
        </span>
        {/*
          Выход — server action, а не ссылка. Next предзагружает <Link> при
          наведении: ссылка на выход разлогинивала бы человека от того, что
          он подвёл к ней курсор. GET-форма тоже не годится — браузер
          отбрасывает query-строку из action.
        */}
        <form action={logout}>
          <button
            type="submit"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Выйти
          </button>
        </form>
      </nav>
    </header>
  )
}
```

- [ ] **Шаг 5: `app/layout.tsx`**

```tsx
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { getSessionUser } from "@/lib/auth/session"
import { SiteNav } from "@/components/site-nav"
import { ThemeProvider } from "@/components/theme-provider"
import "./globals.css"

export const metadata: Metadata = {
  title: "apptemplate",
  description: "Внутреннее приложение",
}

/**
 * Сессия в лейауте нужна только для навигации, поэтому её сбой не должен
 * ронять страницу. При недоступной базе иначе не открылась бы и форма
 * входа: человек увидел бы экран ошибки вместо страницы, на которой можно
 * хотя бы прочитать, что происходит. Войти при упавшей базе всё равно
 * нельзя — но «форма не принимает пароль» и «приложение не открывается»
 * это разные аварии, и вторую диагностировать нечем.
 *
 * Проверку прав это не ослабляет: страницы зовут requireUser отдельно, и
 * там сбой обязан быть громким.
 */
async function navUser() {
  try {
    return await getSessionUser()
  } catch (e) {
    // Next сообщает управляющими исключениями: «маршрут обязан быть
    // динамическим», redirect, notFound. Широкий catch их съедает — и
    // страница молча становится статической, начиная отдавать одну и ту же
    // сессию всем. unstable_rethrow пропускает их дальше и оставляет нам
    // только настоящие сбои.
    unstable_rethrow(e)
    console.error("layout: сессию прочитать не удалось", e)
    return null
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await navUser()
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="bg-background text-foreground antialiased">
        <ThemeProvider>
          {user ? <SiteNav user={user} /> : null}
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
```

- [ ] **Шаг 6: `app/error.tsx`**

```tsx
"use client"

import { Button } from "@/components/ui/button"
import { PageMain } from "@/components/page-main"

// Неожиданные сбои. Ожидаемые ошибки сюда не попадают: их возвращают
// server actions через FormState, и показывает форма.
export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  unstable_retry: () => void
}) {
  return (
    <PageMain>
      <h1 className="text-xl font-medium">Что-то пошло не так</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Сбой в приложении. Если повторная попытка не помогает, покажи этот код
        специалисту: {error.digest ?? "без кода"}
      </p>
      <Button className="mt-4" onClick={() => unstable_retry()}>
        Повторить
      </Button>
    </PageMain>
  )
}
```

В этой версии Next используется `unstable_retry`, а не `reset`. Если сборка ругается на имя пропа — свериться с `node_modules/next/dist/docs/`, а не подставлять `reset` по памяти.

- [ ] **Шаг 7: `app/global-error.tsx`**

`app/error.tsx` ловит сбои **внутри** лейаута. Сбой самого `RootLayout`
происходит выше этой границы, и его не поймает ничто — Next покажет свой
дефолтный экран с англоязычным стектрейсом. Для приложения, которое
развивают доменные специалисты, это худший из возможных исходов.

Этот файл заменяет корневой лейаут целиком, поэтому обязан сам отдавать
`<html>` и `<body>`.

```tsx
"use client"

// Последний рубеж: сбой самого корневого лейаута. app/error.tsx сюда не
// достаёт — он оборачивает содержимое лейаута, а не сам лейаут. Без этого
// файла человек увидел бы служебный экран Next со стектрейсом.
//
// Заменяет корневой лейаут целиком, поэтому html и body — свои. Токенов
// темы здесь нет намеренно: если сломался лейаут, стили могли не доехать,
// и страница обязана остаться читаемой без них.
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string }
}) {
  return (
    <html lang="ru">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "2rem" }}>
        <h1 style={{ fontSize: "1.25rem", fontWeight: 500 }}>
          Приложение не запустилось
        </h1>
        <p style={{ marginTop: "0.5rem" }}>
          Сбой произошёл до того, как страница начала отрисовываться. Чаще
          всего это недоступная база данных или неверные переменные окружения.
        </p>
        <p style={{ marginTop: "0.5rem" }}>
          Покажи специалисту этот код: {error.digest ?? "без кода"}. Подробности
          в журнале сервера — команда /logs.
        </p>
      </body>
    </html>
  )
}
```

- [ ] **Шаг 8: `app/not-found.tsx`**

```tsx
import Link from "next/link"
import { PageMain } from "@/components/page-main"

export default function NotFound() {
  return (
    <PageMain>
      <h1 className="text-xl font-medium">Страница не найдена</h1>
      <Link href="/" className="mt-2 inline-block text-sm underline">
        На главную
      </Link>
    </PageMain>
  )
}
```

- [ ] **Шаг 9: Проверка**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Шаг 10: Коммит**

```bash
git add scripts/build-info.mjs app/layout.tsx app/error.tsx app/global-error.tsx app/not-found.tsx components/page-main.tsx components/site-nav.tsx components/theme-provider.tsx
git commit -m "feat: оболочка приложения — лейаут, навигация, тема, экраны ошибок"
```

---

### Задача 10: Вход

**Files:**
- Create: `app/login/page.tsx`, `app/login/login-form.tsx`
- Modify: `app/login/actions.ts`

`app/login/actions.ts` уже существует: задача 9 завела его с одним `logout`,
потому что `components/site-nav.tsx` импортирует этот экшен, а без него не
собиралось ничего. Тело `logout` там уже такое, как ниже, — **сохрани его
без изменений**, иначе кнопка выхода в навигации перестанет работать.

- [ ] **Шаг 1: `app/login/actions.ts`**

```ts
"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/db"
import type { FormState } from "@/lib/form"
import { verifyPassword, hashPassword } from "@/lib/auth/password"
import { setSessionCookie, clearSessionCookie } from "@/lib/auth/cookie"
import { BY_ADDRESS, BY_LOGIN, createLimiter } from "@/lib/auth/rate-limit"
import { writeAudit } from "@/lib/auth/audit"
import { env } from "@/lib/env"

const schema = z.object({
  login: z.string().trim().min(1, "Укажи логин"),
  password: z.string().min(1, "Укажи пароль"),
})

// Два счётчика, а не один. По логину строго — не дать подобрать пароль
// конкретному человеку. По адресу мягко — за одним адресом стоит NAT, и
// жёсткий порог оставил бы без входа весь офис из-за чужих опечаток.
const byLogin = createLimiter(BY_LOGIN)
const byAddress = createLimiter(BY_ADDRESS)

// Один текст на «нет такого логина» и «неверный пароль». Разные тексты
// подсказывают подбирающему, какие логины существуют.
const REFUSED = "Неверный логин или пароль"

// Отказ занимает не меньше этого времени. Без выравнивания время ответа
// само выдаёт, существует ли логин: на существующем считается scrypt
// (десятки миллисекунд), на несуществующем происходит ранний выход.
const REJECT_DELAY_MS = 400

function minutes(ms: number): number {
  return Math.max(1, Math.ceil(ms / 60_000))
}

/** Отказ с выровненным временем ответа и сохранением введённого логина. */
async function refuse(
  started: number,
  message: string,
  login: string
): Promise<FormState> {
  const spent = Date.now() - started
  if (spent < REJECT_DELAY_MS) {
    await new Promise((done) => setTimeout(done, REJECT_DELAY_MS - spent))
  }
  return { error: message, values: { login } }
}

/**
 * Адрес клиента. Берётся X-Real-IP, который nginx ставит из $remote_addr —
 * то есть из адреса сокета, подделать его через заголовок нельзя.
 *
 * X-Forwarded-For для этого не годится: nginx дописывает реальный адрес в
 * конец уже пришедшей цепочки, а не заменяет её. Значит первый сегмент —
 * это то, что прислал сам клиент, и счётчик по адресу обходился бы сменой
 * заголовка на каждом запросе. Если читать XFF, то только последний
 * сегмент — он проставлен прокси.
 */
async function clientAddress(): Promise<string> {
  const h = await headers()
  const real = h.get("x-real-ip")?.trim()
  if (real) return real
  const chain = h.get("x-forwarded-for")
  return chain?.split(",").pop()?.trim() || "unknown"
}

export async function login(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const started = Date.now()
  const parsed = schema.safeParse({
    login: formData.get("login"),
    password: formData.get("password"),
  })
  // Возврат до выравнивания времени — единственный такой путь, и он
  // безопасен: ветка срабатывает только на форме самих данных (пустое
  // поле), до любого обращения к базе и до упоминания конкретной учётной
  // записи. По времени отсюда узнаётся лишь то, что отправитель и так
  // знает — прислал ли он пустое поле.
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0].message,
      values: { login: String(formData.get("login") ?? "") },
    }
  }

  const login = parsed.data.login.toLowerCase()
  const address = await clientAddress()

  const wait = Math.max(byLogin.retryAfter(login), byAddress.retryAfter(address))
  if (wait > 0) {
    return refuse(
      started,
      `Слишком много попыток. Попробуй через ${minutes(wait)} мин.`,
      login
    )
  }

  await bootstrapOwnerIfEmpty()

  const user = await prisma.user.findUnique({ where: { login } })
  if (
    !user ||
    user.status !== "active" ||
    !user.passwordHash ||
    !verifyPassword(parsed.data.password, user.passwordHash)
  ) {
    // Блокировка обязана быть видна снаружи: журнал аудита пишет мутации,
    // а это отказ. Без строки в серверном логе о переборе не узнает никто —
    // смотреть его можно только командой /logs.
    if (byLogin.fail(login)) {
      console.warn(`вход заблокирован по логину: ${login}`)
    }
    if (byAddress.fail(address)) {
      console.warn(`вход заблокирован по адресу: ${address}`)
    }
    return refuse(started, REFUSED, login)
  }

  byLogin.reset(login)
  byAddress.reset(address)
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  })
  // setSessionCookie сама собирает и подписывает токен: место, где решается
  // срок жизни и флаги куки, в проекте ровно одно.
  await setSessionCookie(user.login, env.APP_AUTH_SECRET)
  await writeAudit(user.login, "login", "User", user.id)
  redirect("/")
}

export async function logout(): Promise<void> {
  await clearSessionCookie()
  redirect("/login")
}

/**
 * Ленивый bootstrap владельца: работает только при пустой таблице.
 * Так первый вход возможен без ручного захода в базу, а на живом
 * контуре с людьми переменные уже ничего не делают.
 */
let tableKnownNonEmpty = false

async function bootstrapOwnerIfEmpty(): Promise<void> {
  // Один процесс на контур, поэтому флага в памяти достаточно: после
  // первого же непустого ответа лишний запрос на каждый вход не нужен.
  if (tableKnownNonEmpty) return

  const { APP_BOOTSTRAP_LOGIN, APP_BOOTSTRAP_PASSWORD, APP_BOOTSTRAP_NAME } = env
  if (!APP_BOOTSTRAP_LOGIN || !APP_BOOTSTRAP_PASSWORD) return
  if ((await prisma.user.count()) > 0) {
    tableKnownNonEmpty = true
    return
  }

  try {
    await prisma.user.create({
      data: {
        login: APP_BOOTSTRAP_LOGIN.toLowerCase(),
        name: APP_BOOTSTRAP_NAME ?? "Владелец",
        role: "admin",
        passwordHash: hashPassword(APP_BOOTSTRAP_PASSWORD),
      },
    })
  } catch (e) {
    // Два одновременных входа на пустой базе видят count() == 0 оба, и
    // второй упирается в уникальный индекс. Это не авария: запись уже
    // создана, продолжаем вход обычным путём. Без перехвата человек,
    // дважды нажавший «Войти» на чистом контуре, получил бы падение.
    if (
      !(e instanceof Prisma.PrismaClientKnownRequestError) ||
      e.code !== "P2002"
    ) {
      throw e
    }
  }
  tableKnownNonEmpty = true
}
```

Сигнатуры сверены с реальными модулями после задачи 7:
`setSessionCookie(login, secret, rescue = false)` сама собирает токен;
у `Limiter` методы `retryAfter(key)` (миллисекунды до разблокировки, 0 —
пускаем), `fail(key)`, `reset(key)`, `size()`. Метода `allow` там нет.

- [ ] **Шаг 2: `app/login/login-form.tsx`**

```tsx
"use client"

import { useActionState } from "react"
import { login } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FormState } from "@/lib/form"

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    login,
    null
  )
  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="login">Логин</Label>
        {/*
          key привязан к значению: defaultValue применяется только при
          монтировании, и без пересоздания поля Base UI предупреждает о
          смене значения у неконтролируемого контрола, а показанное не
          обновляется. Контролируемое поле здесь было бы дороже: состояние
          ради одного случая — вернуть введённое после отказа.
        */}
        <Input
          key={state?.values?.login ?? ""}
          id="login"
          name="login"
          autoComplete="username"
          autoFocus
          defaultValue={state?.values?.login ?? ""}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Пароль</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
        />
      </div>
      {state?.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Проверяю…" : "Войти"}
      </Button>
    </form>
  )
}
```

- [ ] **Шаг 3: `app/login/page.tsx`**

```tsx
import { redirect, unstable_rethrow } from "next/navigation"
import { getSessionUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { LoginForm } from "./login-form"

export default async function LoginPage() {
  // Проверка живёт здесь, а не в гейте: здесь есть база, и отозванная
  // сессия не создаёт петлю редиректов.
  //
  // Сбой чтения сессии здесь не громкий — в отличие от остальных страниц.
  // Это единственная страница, которая обязана открыться, когда сломано
  // всё остальное: проверка нужна лишь чтобы увести уже вошедшего, и если
  // ответа нет, показать форму безопаснее, чем отдать 500 без объяснений.
  // Войти при упавшей базе всё равно нельзя — но человек увидит внятную
  // ошибку в форме, а не пустой экран.
  let signedIn = false
  try {
    signedIn = (await getSessionUser()) !== null
  } catch (e) {
    unstable_rethrow(e)
    console.error("login: сессию прочитать не удалось", e)
  }
  if (signedIn) redirect("/")

  return (
    <PageMain className="flex min-h-svh flex-col items-center justify-center">
      <h1 className="mb-6 text-xl font-medium">Вход</h1>
      <LoginForm />
    </PageMain>
  )
}
```

- [ ] **Шаг 4: Проверить руками**

Run: `npm run dev`, открыть `http://localhost:3000`
Expected: переброс на `/login`; вход парой из `APP_BOOTSTRAP_*` пускает на главную; неверный пароль показывает «Неверный логин или пароль». Остановить dev-сервер.

- [ ] **Шаг 5: Коммит**

```bash
git add app/login
git commit -m "feat: вход по логину с ограничением попыток"
```

---

### Задача 11: Учётные записи и роли

**Files:**
- Create: `app/users/page.tsx`, `app/users/actions.ts`, `app/users/user-form.tsx`, `app/users/role-cell.tsx`, `app/users/status-cell.tsx`

`lib/domain/roles.ts` уже существует — он создан в задаче 8, потому что
ранг прав в `lib/auth/session.ts` берётся оттуда же.

**Каждая страница и каждое действие здесь начинаются с `requireRole("admin")`.**
Гейт `proxy.ts` проверяет только подпись куки: отключённый пользователь и
пользователь с недостаточной ролью его проходят. Забытый вызов означает
открытый экран, и заметить это снаружи нечем — кроме e2e из задачи 18,
который обходит все маршруты навигации без прав.

- [ ] **Шаг 1: `app/users/actions.ts`**

```ts
"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { prisma } from "@/lib/db"
import type { FormState } from "@/lib/form"
import { requireRole } from "@/lib/auth/session"
import { hashPassword, validatePassword } from "@/lib/auth/password"
import { writeAudit } from "@/lib/auth/audit"
import { ROLES } from "@/lib/domain/roles"

const createSchema = z.object({
  login: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Логин короче двух символов")
    .regex(/^[a-z0-9._-]+$/, "Логин — латиница, цифры, точка, дефис, подчёркивание"),
  name: z.string().trim().min(1, "Укажи имя"),
  role: z.enum(ROLES),
  password: z.string(),
})

export async function createUser(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const actor = await requireRole("admin")
  // Введённое возвращается вместе с любой ошибкой: React сбрасывает
  // неконтролируемые поля после server action, и без этого форму из
  // четырёх полей пришлось бы набирать заново из-за одной опечатки.
  // Пароль не возвращаем никогда — он не должен уезжать обратно в разметку.
  const values = {
    login: String(formData.get("login") ?? ""),
    name: String(formData.get("name") ?? ""),
  }
  const parsed = createSchema.safeParse({
    login: formData.get("login"),
    name: formData.get("name"),
    role: formData.get("role"),
    password: formData.get("password"),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, values }
  }

  // Политика пароля — из lib/auth/password.ts, а не длиной в схеме Zod.
  // Иначе правило «пароль из одних цифр не годится» существовало бы только
  // в модуле, а форма, которая заводит учётные записи, его не применяла бы.
  const passwordError = validatePassword(parsed.data.password)
  if (passwordError) return { error: passwordError, values }

  const exists = await prisma.user.findUnique({
    where: { login: parsed.data.login },
  })
  if (exists) return { error: "Такой логин уже занят", values }

  const user = await prisma.user.create({
    data: {
      login: parsed.data.login,
      name: parsed.data.name,
      role: parsed.data.role,
      passwordHash: hashPassword(parsed.data.password),
    },
  })
  // Пароль в detail не пишется никогда.
  await writeAudit(actor.login, "create", "User", user.id, `роль ${user.role}`)
  revalidatePath("/users")
  return { success: `Учётная запись ${user.login} создана` }
}

const roleSchema = z.object({
  id: z.string().min(1),
  role: z.enum(ROLES),
})

const statusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["active", "disabled"]),
})

export async function changeRole(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const actor = await requireRole("admin")
  const parsed = roleSchema.safeParse({
    id: formData.get("id"),
    role: formData.get("role"),
  })
  if (!parsed.success) return { error: "Неверные данные" }

  if (parsed.data.id === actor.id && parsed.data.role !== "admin") {
    return { error: "Нельзя снять права администратора с самого себя" }
  }

  const user = await prisma.user.update({
    where: { id: parsed.data.id },
    data: { role: parsed.data.role },
  })
  await writeAudit(actor.login, "change-role", "User", user.id, `→ ${user.role}`)
  revalidatePath("/users")
  return { success: "Роль изменена" }
}

export async function changeStatus(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const actor = await requireRole("admin")
  const parsed = statusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  })
  if (!parsed.success) return { error: "Неверные данные" }

  if (parsed.data.id === actor.id && parsed.data.status === "disabled") {
    return { error: "Нельзя отключить самого себя" }
  }

  const disabling = parsed.data.status === "disabled"
  const user = await prisma.user.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      // Отключение обязано выгонять немедленно. Без этой отметки человек
      // с уже выданной кукой продолжал бы работать до её истечения — то
      // есть отключение выглядело бы сделанным, ничего не сделав.
      // sessionsValidFrom проверяет getSessionUser при каждом запросе.
      //
      // При возврате доступа отметка НЕ снимается, и undefined здесь
      // означает «не трогать», а не «очистить». Это осознанно: сессии,
      // отозванные при отключении, обязаны остаться мёртвыми — иначе
      // старая кука ожила бы вместе с учётной записью, и отключение
      // переставало бы что-либо гарантировать задним числом. Человек
      // входит заново, это одно действие.
      sessionsValidFrom: disabling ? new Date() : undefined,
    },
  })
  await writeAudit(
    actor.login,
    disabling ? "disable" : "enable",
    "User",
    user.id
  )
  revalidatePath("/users")
  return { success: disabling ? "Учётная запись отключена" : "Доступ возвращён" }
}
```

Проверка «нельзя разжаловать себя» — не украшение: единственный администратор, снявший себе права, запирает раздел навсегда, и починить это можно только через `psql`.

- [ ] **Шаг 2: `app/users/user-form.tsx`**

```tsx
"use client"

import { useActionState } from "react"
import { createUser } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ROLES } from "@/lib/domain/roles"
import type { FormState } from "@/lib/form"

export function UserForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    createUser,
    null
  )
  return (
    <form action={action} className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <div className="flex flex-col gap-2">
        <Label htmlFor="login">Логин</Label>
        <Input
          key={state?.values?.login ?? ""}
          id="login"
          name="login"
          defaultValue={state?.values?.login ?? ""}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Имя</Label>
        <Input
          key={state?.values?.name ?? ""}
          id="name"
          name="name"
          defaultValue={state?.values?.name ?? ""}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="role">Роль</Label>
        {/*
          Примитив реестра, а не нативный <select>: правило проекта запрещает
          самописные аналоги того, что есть в shadcn. Base UI отдаёт значение
          в FormData через проп name на Root — обходных путей не нужно.
        */}
        <Select name="role" defaultValue="viewer">
          <SelectTrigger id="role" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Пароль</Label>
        <Input id="password" name="password" type="password" />
      </div>
      <Button type="submit" disabled={pending}>
        Создать
      </Button>
      {state?.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p className="text-sm text-muted-foreground">{state.success}</p>
      ) : null}
    </form>
  )
}
```

- [ ] **Шаг 3: `app/users/role-cell.tsx`**

Экран, который показывает роль, но не даёт её изменить, оставил бы
`changeRole` мёртвым кодом — а мёртвый код в шаблоне через месяц выглядит
как незаконченная фича, и кто-нибудь начнёт её «доделывать».

```tsx
"use client"

import { useActionState } from "react"
import { changeRole } from "./actions"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ROLES } from "@/lib/domain/roles"
import type { FormState } from "@/lib/form"

export function RoleCell({ id, role }: { id: string; role: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    changeRole,
    null
  )
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      {/*
        key привязан к значению: после смены роли revalidatePath
        перерисовывает страницу, но строка таблицы не размонтируется —
        тот же Select получает изменившийся defaultValue, и Base UI
        предупреждает о смене значения у неконтролируемого контрола.
      */}
      <Select key={role} name="role" defaultValue={role}>
        <SelectTrigger className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLES.map((r) => (
            <SelectItem key={r} value={r}>
              {r}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        Сохранить
      </Button>
      {state?.error ? (
        <span role="alert" className="text-sm text-destructive">
          {state.error}
        </span>
      ) : null}
    </form>
  )
}
```

- [ ] **Шаг 4: `app/users/status-cell.tsx`**

Без этого экрана `status` и `sessionsValidFrom` в схеме остаются
недостижимыми: бейдж их показывает, а выставить нечем. Отключить
уволившегося было бы можно только через `psql`.

```tsx
"use client"

import { useActionState } from "react"
import { changeStatus } from "./actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { FormState } from "@/lib/form"

export function StatusCell({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    changeStatus,
    null
  )
  const active = status === "active"
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={active ? "disabled" : "active"} />
      <Badge variant={active ? "secondary" : "outline"}>
        {active ? "активна" : "отключена"}
      </Badge>
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        {active ? "Отключить" : "Вернуть доступ"}
      </Button>
      {state?.error ? (
        <span role="alert" className="text-sm text-destructive">
          {state.error}
        </span>
      ) : null}
    </form>
  )
}
```

- [ ] **Шаг 5: `app/users/page.tsx`**

```tsx
import { prisma } from "@/lib/db"
import { requireRole } from "@/lib/auth/session"
import { formatDateTime } from "@/lib/domain/dates"
import { PageMain } from "@/components/page-main"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { RoleCell } from "./role-cell"
import { StatusCell } from "./status-cell"
import { UserForm } from "./user-form"

export default async function UsersPage() {
  await requireRole("admin")
  const users = await prisma.user.findMany({ orderBy: { login: "asc" } })

  return (
    <PageMain>
      <h1 className="text-xl font-medium">Пользователи</h1>
      <div className="mt-6">
        <UserForm />
      </div>
      <Table className="mt-8">
        <TableHeader>
          <TableRow>
            <TableHead>Логин</TableHead>
            <TableHead>Имя</TableHead>
            <TableHead>Статус</TableHead>
            <TableHead>Роль</TableHead>
            <TableHead>Последний вход</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell>{u.login}</TableCell>
              <TableCell>{u.name}</TableCell>
              <TableCell>
                <StatusCell id={u.id} status={u.status} />
              </TableCell>
              <TableCell>
                <RoleCell id={u.id} role={u.role} />
              </TableCell>
              <TableCell>
                {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </PageMain>
  )
}
```

- [ ] **Шаг 6: Проверка**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Шаг 7: Коммит**

```bash
git add app/users
git commit -m "feat: раздел учётных записей и ролей"
```

---

### Задача 12: Журнал аудита

**Files:**
- Create: `app/audit/page.tsx`

- [ ] **Шаг 1: `app/audit/page.tsx`**

```tsx
import { prisma } from "@/lib/db"
import { requireRole } from "@/lib/auth/session"
import { formatDateTime } from "@/lib/domain/dates"
import { PageMain } from "@/components/page-main"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// Последние 200 записей. Постраничность появится, когда журнал перерастёт
// экран — раньше это лишний код.
const LIMIT = 200

export default async function AuditPage() {
  await requireRole("admin")
  const rows = await prisma.auditLog.findMany({
    orderBy: { ts: "desc" },
    take: LIMIT,
  })

  return (
    <PageMain>
      <h1 className="text-xl font-medium">Журнал</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Последние {LIMIT} записей. Каждая мутация данных попадает сюда.
      </p>
      <Table className="mt-6">
        <TableHeader>
          <TableRow>
            <TableHead>Когда</TableHead>
            <TableHead>Кто</TableHead>
            <TableHead>Что</TableHead>
            <TableHead>Объект</TableHead>
            <TableHead>Подробности</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {/*
            Пустая таблица из одних заголовков читается как поломка. Строка
            о том, что записей нет, отличает «пусто» от «сломано» — на
            свежем контуре это первое, что увидит человек.
          */}
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-muted-foreground">
                Записей пока нет.
              </TableCell>
            </TableRow>
          ) : null}
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{formatDateTime(r.ts)}</TableCell>
              <TableCell>{r.actor}</TableCell>
              <TableCell>{r.action}</TableCell>
              <TableCell>
                {r.entity} {r.entityId}
              </TableCell>
              <TableCell>{r.detail || "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </PageMain>
  )
}
```

- [ ] **Шаг 2: Проверка**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Шаг 3: Коммит**

```bash
git add app/audit
git commit -m "feat: экран журнала аудита"
```

---

### Задача 13: Образцовая фича — расчёт

`lib/domain/expenses.ts` — чистый модуль: без React, без Prisma, без I/O. Именно на него ссылается правило «доменная логика лежит отдельно и покрыта unit-тестами».

**Files:**
- Create: `lib/domain/expenses.ts`, `lib/domain/expenses.test.ts`

- [ ] **Шаг 1: Написать падающий тест**

`lib/domain/expenses.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { CATEGORIES, isCategory, totalByCategory, total } from "./expenses"

const rows = [
  { amountMinor: 10000, category: "Софт" },
  { amountMinor: 2550, category: "Софт" },
  { amountMinor: 40000, category: "Оборудование" },
]

describe("totalByCategory", () => {
  it("складывает копейки внутри категории", () => {
    const result = totalByCategory(rows)
    expect(result.map((r) => [r.category, r.amountMinor])).toEqual([
      ["Оборудование", 40000],
      ["Софт", 12550],
    ])
    expect(result[0].share).toBeCloseTo(40000 / 52550, 10)
    expect(result[1].share).toBeCloseTo(12550 / 52550, 10)
  })

  // Домен округления не делает, поэтому доли складываются в единицу точно.
  // Если округление однажды переедет сюда, этот тест упадёт — и правильно:
  // на восьми категориях округлённые доли дают 104%.
  it("доли складываются в единицу", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      amountMinor: 100,
      category: `К${i}`,
    }))
    const sum = totalByCategory(many).reduce((acc, r) => acc + r.share, 0)
    expect(sum).toBeCloseTo(1, 10)
  })

  it("на одной записи отдаёт долю единицей", () => {
    expect(totalByCategory([{ amountMinor: 12345, category: "Софт" }])[0].share)
      .toBe(1)
  })

  it("сортирует по убыванию суммы, а не по алфавиту", () => {
    expect(totalByCategory(rows)[0].category).toBe("Оборудование")
  })

  it("на пустом списке отдаёт пустой список, а не делит на ноль", () => {
    expect(totalByCategory([])).toEqual([])
  })
})

describe("total", () => {
  it("складывает всё", () => {
    expect(total(rows)).toBe(52550)
  })

  it("на пустом списке — ноль", () => {
    expect(total([])).toBe(0)
  })
})

describe("isCategory", () => {
  it("узнаёт известную категорию", () => {
    expect(isCategory("Софт")).toBe(true)
  })

  it("не узнаёт чужую", () => {
    expect(isCategory("Прочее и разное")).toBe(false)
  })

  it("список категорий не пуст", () => {
    expect(CATEGORIES.length).toBeGreaterThan(0)
  })
})
```

- [ ] **Шаг 2: Убедиться, что тест падает**

Run: `npx vitest run lib/domain/expenses.test.ts`
Expected: FAIL, `Failed to resolve import "./expenses"`

- [ ] **Шаг 3: Реализация**

`lib/domain/expenses.ts`:

```ts
// ОБРАЗЕЦ доменного модуля: чистые функции, без React, без Prisma, без I/O.
// Всё, что можно посчитать без базы, считается здесь и проверяется
// unit-тестами. Страница получает готовые числа.

export const CATEGORIES = [
  "Софт",
  "Оборудование",
  "Услуги",
  "Командировки",
] as const

export type Category = (typeof CATEGORIES)[number]

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value)
}

export interface ExpenseRow {
  amountMinor: number
  category: string
}

/**
 * Доли осмысленны, пока суммы одного знака. На возвратах доля перестаёт
 * быть долей: при тратах 10 000 и возврате 3 000 итог 7 000, и категория
 * трат получает 143%, а категория возврата — минус 43%. Полный возврат даёт
 * итог ноль, и функция вернёт пустой список.
 *
 * Здесь это не проверяется намеренно: суммы приходят из server action, где
 * отрицательные и нулевые уже отклонены с сообщением формы. Появятся
 * возвраты как отдельная сущность — считать их долю придётся иначе, и
 * решать это надо будет там, а не подпирать здесь.
 */

export interface CategoryTotal {
  category: string
  amountMinor: number
  /**
   * Доля от общей суммы, 0…1. **Не округляется.**
   *
   * Округление — решение о показе, а не о расчёте, и в домене ему не место.
   * Округляя здесь, мы получали бы доли, которые в сумме дают не единицу:
   * три равные категории превращались бы в 33% + 33% + 33% = 99%, а восемь —
   * в 104%. Экран округляет одно число в момент показа, и никто не
   * складывает проценты глазами; домен, округливший заранее, врал бы всем
   * своим потребителям сразу, включая будущие отчёты и выгрузки.
   */
  share: number
}

export function total(rows: ExpenseRow[]): number {
  return rows.reduce((sum, r) => sum + r.amountMinor, 0)
}

/** Суммы по категориям, по убыванию. Пустой вход — пустой выход. */
export function totalByCategory(rows: ExpenseRow[]): CategoryTotal[] {
  const all = total(rows)
  if (all === 0) return []

  const sums = new Map<string, number>()
  for (const r of rows) {
    sums.set(r.category, (sums.get(r.category) ?? 0) + r.amountMinor)
  }

  return [...sums.entries()]
    .map(([category, amountMinor]) => ({
      category,
      amountMinor,
      share: amountMinor / all,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor)
}
```

- [ ] **Шаг 4: Убедиться, что тесты проходят**

Run: `npx vitest run lib/domain/expenses.test.ts`
Expected: PASS, 10 тестов

- [ ] **Шаг 5: Коммит**

```bash
git add lib/domain/expenses.ts lib/domain/expenses.test.ts
git commit -m "feat: доменный расчёт образцовой фичи"
```

---

### Задача 14: Образцовая фича — экран

**Files:**
- Create: `app/expenses/page.tsx`, `app/expenses/actions.ts`, `app/expenses/expense-form.tsx`

- [ ] **Шаг 1: `app/expenses/actions.ts`**

```ts
"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { prisma } from "@/lib/db"
import type { FormState } from "@/lib/form"
import { requireRole } from "@/lib/auth/session"
import { writeAudit } from "@/lib/auth/audit"
import { parseDateInputValue } from "@/lib/domain/dates"
import {
  MAX_AMOUNT_MINOR,
  formatMoney,
  parseMoneyToMinor,
} from "@/lib/domain/money"
import { CATEGORIES } from "@/lib/domain/expenses"

// Деньги приходят строкой из формы. Разбор — только parseMoneyToMinor:
// Number("12,34") даёт NaN, и через float сумма всё равно поехала бы.
const schema = z.object({
  date: z.string(),
  title: z.string().trim().min(1, "Укажи назначение"),
  category: z.enum(CATEGORIES),
  amount: z.string(),
})

export async function createExpense(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const actor = await requireRole("editor")
  const values = {
    date: String(formData.get("date") ?? ""),
    title: String(formData.get("title") ?? ""),
    category: String(formData.get("category") ?? ""),
    amount: String(formData.get("amount") ?? ""),
  }
  // Схема читает из formData, а не из values: values уже прогнаны через
  // String(), и на этом теряется возможность отличить строку от файла или
  // отсутствующего поля. Упрощать до safeParse(values) не надо — проверка
  // типов ослабнет незаметно.
  const parsed = schema.safeParse({
    date: formData.get("date"),
    title: formData.get("title"),
    category: formData.get("category"),
    amount: formData.get("amount"),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, values }
  }

  // Сумма разбирается отдельно, а не цепочкой transform+refine внутри схемы:
  // так сообщение об ошибке пишется там же, где принимается решение,
  // и тип на выходе остаётся числом без хитростей вывода типов.
  // Разбор даты — через доменный модуль, а не new Date по месту: строка
  // «2026-02-31» проходит проверку формата, но движок молча переносит её
  // на 3 марта. parseDateInputValue такую сверку делает.
  const date = parseDateInputValue(parsed.data.date)
  if (date === null) {
    // Введённое эхом в тексте ошибки, а не только в values: поле
    // type="date" не умеет показать невалидную строку — браузер отдаёт
    // пустое значение. Без эха человек видит пустое поле и сообщение,
    // которому нечего пояснять.
    return { error: `Дата «${values.date}» не похожа на дату`, values }
  }

  const amountMinor = parseMoneyToMinor(parsed.data.amount)
  if (amountMinor === null) return { error: "Сумма не похожа на число", values }
  if (amountMinor <= 0) return { error: "Сумма должна быть больше нуля", values }
  // Граница не выдумана: amountMinor хранится как Int, а это int4 в
  // PostgreSQL — 2 147 483 647 копеек. Без этой проверки сумма прошла бы
  // разбор и упала в базе ошибкой драйвера, которую специалисту читать
  // нечем. Нужны суммы больше — это BigInt в схеме, отдельное решение.
  if (amountMinor > MAX_AMOUNT_MINOR) {
    return {
      error: `Сумма больше предельной (${formatMoney(MAX_AMOUNT_MINOR)})`,
      values,
    }
  }

  const expense = await prisma.expense.create({
    data: {
      date,
      title: parsed.data.title,
      category: parsed.data.category,
      amountMinor,
    },
  })
  await writeAudit(
    actor.login,
    "create",
    "Expense",
    expense.id,
    `${expense.category}, ${expense.amountMinor} коп.`
  )
  revalidatePath("/expenses")
  return { success: "Расход добавлен" }
}
```

- [ ] **Шаг 2: `app/expenses/expense-form.tsx`**

```tsx
"use client"

import { useActionState } from "react"
import { createExpense } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CATEGORIES } from "@/lib/domain/expenses"
import type { FormState } from "@/lib/form"

export function ExpenseForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    createExpense,
    null
  )
  return (
    <form
      action={action}
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="date">Дата</Label>
        <Input
          key={state?.values?.date || today}
          id="date"
          name="date"
          type="date"
          defaultValue={state?.values?.date || today}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Назначение</Label>
        <Input
          key={state?.values?.title ?? ""}
          id="title"
          name="title"
          defaultValue={state?.values?.title ?? ""}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="category">Категория</Label>
        <Select
          key={state?.values?.category || CATEGORIES[0]}
          name="category"
          defaultValue={state?.values?.category || CATEGORIES[0]}
        >
          <SelectTrigger id="category" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="amount">Сумма</Label>
        <Input
          key={state?.values?.amount ?? ""}
          id="amount"
          name="amount"
          inputMode="decimal"
          placeholder="1 234,56"
          defaultValue={state?.values?.amount ?? ""}
        />
      </div>
      <Button type="submit" disabled={pending}>
        Добавить
      </Button>
      {state?.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p className="text-sm text-muted-foreground">{state.success}</p>
      ) : null}
    </form>
  )
}
```

- [ ] **Шаг 3: `app/expenses/page.tsx`**

```tsx
import { prisma } from "@/lib/db"
import { getSessionUser, requireUser } from "@/lib/auth/session"
import { formatDate, toDateInputValue } from "@/lib/domain/dates"
import { formatMoney } from "@/lib/domain/money"
import { total, totalByCategory } from "@/lib/domain/expenses"
import { PageMain } from "@/components/page-main"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ExpenseForm } from "./expense-form"

export default async function ExpensesPage() {
  await requireUser()
  const user = await getSessionUser()
  const canWrite = user?.role === "editor" || user?.role === "admin"

  const rows = await prisma.expense.findMany({ orderBy: { date: "desc" } })
  const byCategory = totalByCategory(rows)

  return (
    <PageMain>
      <h1 className="text-xl font-medium">Расходы</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Образцовый раздел: по нему строятся новые фичи. Когда появится первая
        настоящая — этот раздел удаляется, строка в CHECKLIST.md об этом
        напоминает.
      </p>

      {canWrite ? (
        <div className="mt-6">
          <ExpenseForm today={toDateInputValue(new Date())} />
        </div>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Всего</CardDescription>
            <CardTitle className="text-lg">{formatMoney(total(rows))}</CardTitle>
          </CardHeader>
        </Card>
        {byCategory.map((c) => (
          <Card key={c.category}>
            <CardHeader>
              {/*
                Округление живёт здесь: домен отдаёт точную долю. Проценты
                округляются независимо друг от друга, поэтому сложенные
                глазами могут дать не ровно 100 — восемь равных категорий
                покажут по 13%. Компенсировать это не нужно: карточки
                читают по одной, а метод наибольших остатков в образцовом
                коде стоит дороже, чем польза от ровной суммы.
              */}
              <CardDescription>
                {c.category} · {Math.round(c.share * 100)}%
              </CardDescription>
              <CardTitle className="text-lg">
                {formatMoney(c.amountMinor)}
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Table className="mt-8">
        <TableHeader>
          <TableRow>
            <TableHead>Дата</TableHead>
            <TableHead>Назначение</TableHead>
            <TableHead>Категория</TableHead>
            <TableHead className="text-right">Сумма</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-muted-foreground">
                {canWrite
                  ? "Пока ничего не добавлено — заполни форму выше."
                  : "Пока ничего не добавлено."}
              </TableCell>
            </TableRow>
          ) : null}
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{formatDate(r.date)}</TableCell>
              <TableCell>{r.title}</TableCell>
              <TableCell>{r.category}</TableCell>
              <TableCell className="text-right">
                {formatMoney(r.amountMinor)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </PageMain>
  )
}
```

- [ ] **Шаг 4: Проверка**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Шаг 5: Коммит**

```bash
git add app/expenses
git commit -m "feat: образцовый раздел «Расходы»"
```

---

### Задача 15: Плашка окружения и сведения о сборке

**Files:**
- Create: `lib/build-info.ts`, `lib/build-info.test.ts`, `components/env-badge.tsx`

`scripts/build-info.mjs` уже существует — он создан в задаче 9, потому что
`prebuild` ссылается на него с самого начала и без него не собирается ничего.

- [ ] **Шаг 1: `lib/build-info.ts`**

```ts
import { readFileSync } from "node:fs"

export interface BuildInfo {
  commit: string
  builtAt: string | null
}

/** Куда `scripts/build-info.mjs` кладёт сведения перед сборкой. */
export const BUILD_INFO_PATH = "var/build-info.json"

/**
 * Сведения о сборке. Файла нет при `next dev` — это нормально, локально
 * показывать нечего.
 *
 * Путь параметром, чтобы тесты не трогали настоящий файл: тест, который
 * подменяет и восстанавливает глобальное состояние, однажды столкнётся с
 * параллельным прогоном или упадёт, не прибрав за собой.
 */
export function readBuildInfo(path: string = BUILD_INFO_PATH): BuildInfo {
  try {
    const raw = readFileSync(path, "utf8")
    const parsed = JSON.parse(raw) as Partial<BuildInfo>
    return {
      commit: parsed.commit ?? "unknown",
      builtAt: parsed.builtAt ?? null,
    }
  } catch {
    return { commit: "dev", builtAt: null }
  }
}
```

- [ ] **Шаг 2: `lib/build-info.test.ts`**

Четыре исхода — по одному на каждый способ, которым файла может не
оказаться в пригодном виде. Файл берётся временный: настоящий пишет
`prebuild`, и подменять его в тестах значит зависеть от порядка команд.

```ts
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { readBuildInfo } from "./build-info"

let dir: string
const at = (name: string) => join(dir, name)

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "build-info-"))
  writeFileSync(at("full.json"), JSON.stringify({ commit: "abc1234", builtAt: "2026-08-27T09:30:44.594Z" }))
  writeFileSync(at("empty.json"), "{}")
  writeFileSync(at("garbage.json"), "это не json {{{")
})

afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe("readBuildInfo", () => {
  it("читает коммит и время сборки", () => {
    expect(readBuildInfo(at("full.json"))).toEqual({
      commit: "abc1234",
      builtAt: "2026-08-27T09:30:44.594Z",
    })
  })

  // Локально файла нет никогда: его пишет prebuild, а next dev не собирает.
  // Падение здесь уронило бы главную страницу на машине разработчика.
  it("без файла отдаёт заглушку, а не падает", () => {
    expect(readBuildInfo(at("нет-такого.json"))).toEqual({
      commit: "dev",
      builtAt: null,
    })
  })

  it("на битом файле отдаёт ту же заглушку", () => {
    expect(readBuildInfo(at("garbage.json"))).toEqual({
      commit: "dev",
      builtAt: null,
    })
  })

  // Файл есть и разобрался, но полей нет — это не «локально», а «сборка
  // была, а сведения потерялись». Отсюда unknown, а не dev.
  it("на пустом объекте отличает потерянные сведения от их отсутствия", () => {
    expect(readBuildInfo(at("empty.json"))).toEqual({
      commit: "unknown",
      builtAt: null,
    })
  })
})
```

- [ ] **Шаг 3: `components/env-badge.tsx`**

```tsx
import { env } from "@/lib/env"
import { readBuildInfo } from "@/lib/build-info"
import { formatDateTime } from "@/lib/domain/dates"

/**
 * Плашка «где я нахожусь». Контур один и он боевой: песочницы, где можно
 * ломать бесплатно, в этом проекте нет. Человек должен увидеть это до того,
 * как что-то нажмёт, поэтому на боевом плашка заметная.
 */
export function EnvBadge({ url }: { url: string }) {
  const build = readBuildInfo()
  const production = env.APP_ENV === "production"

  return (
    <div
      data-testid="env-badge"
      data-env={env.APP_ENV}
      className={
        production
          ? "rounded-md border border-destructive bg-destructive/10 px-4 py-3 text-destructive"
          : "rounded-md border border-border bg-muted px-4 py-3 text-muted-foreground"
      }
    >
      <div className="font-medium">
        {production ? "БОЕВОЙ КОНТУР" : "Локальная разработка"}
      </div>
      <div className="mt-1 text-sm">
        {url} · коммит {build.commit}
        {build.builtAt ? ` · собрано ${formatDateTime(new Date(build.builtAt))}` : ""}
      </div>
      {production ? (
        <div className="mt-1 text-sm">
          Здесь работают живые люди с настоящими данными. Проверять изменения
          негде: они сразу тут.
        </div>
      ) : null}
    </div>
  )
}
```

- [ ] **Шаг 4: Проверка**

Run: `node scripts/build-info.mjs && cat var/build-info.json`
Expected: файл создан, в нём короткий SHA и время.

- [ ] **Шаг 5: Коммит**

```bash
git add lib/build-info.ts lib/build-info.test.ts components/env-badge.tsx
git commit -m "feat: плашка окружения и сведения о сборке"
```

---

### Задача 16: Главная страница

Читает `AGENTS.md`, `CHECKLIST.md` и файлы `docs/commands/` с диска. Правила на экране и правила, которые читает агент, — один и тот же текст: разойтись они не могут.

**Files:**
- Create: `app/page.tsx`, `components/markdown-view.tsx`

- [ ] **Шаг 1: `components/markdown-view.tsx`**

```tsx
// Минимальный показ markdown без библиотеки: заголовки, списки, код и
// таблицы отдаются моноширинным блоком с сохранением переносов.
// Полноценный рендерер — новая зависимость ради страницы, которую читают
// раз в месяц; текст важнее вёрстки.
export function MarkdownView({ source }: { source: string }) {
  return (
    <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md border border-border bg-muted p-4 text-sm leading-relaxed">
      {source}
    </pre>
  )
}
```

- [ ] **Шаг 2: `app/page.tsx`**

```tsx
import { readFileSync, readdirSync } from "node:fs"
import { headers } from "next/headers"
import { requireUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { EnvBadge } from "@/components/env-badge"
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

export default async function HomePage() {
  await requireUser()
  const host = (await headers()).get("host") ?? "localhost:3000"
  const commands = readCommands()

  return (
    <PageMain className="flex flex-col gap-8">
      <EnvBadge url={host} />

      <section>
        <h2 className="mb-3 text-lg font-medium">Что умеет это приложение</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Список возможностей ведётся в CHECKLIST.md. Чего в нём нет — того в
          приложении нет, и строить это без решения владельца не нужно.
        </p>
        <MarkdownView source={readOrNote("CHECKLIST.md")} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Как здесь работают</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Ровно тот текст, который читает агент перед каждой правкой.
        </p>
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

- [ ] **Шаг 3: Проверка**

Run: `npm run typecheck && npm run lint`
Expected: PASS. Разделы «Как здесь работают» и «Команды» пока покажут «файл не найден» — эти файлы появятся в фазах 2 и 3.

- [ ] **Шаг 4: Коммит**

```bash
git add app/page.tsx components/markdown-view.tsx
git commit -m "feat: главная страница с плашкой окружения и правилами"
```

---

### Задача 17: Сид

**Files:**
- Create: `prisma/seed.ts`

- [ ] **Шаг 1: `prisma/seed.ts`**

```ts
import { PrismaClient } from "@prisma/client"
import { env } from "../lib/env"
import { hashPassword } from "../lib/auth/password"
import { CATEGORIES } from "../lib/domain/expenses"

// Демо-данные только локально. На боевом контуре выдуманные расходы
// кто-нибудь примет за настоящие, и заметить подделку будет нечем.
const prisma = new PrismaClient()

async function main() {
  // Окружение — только через lib/env.ts, как и везде в проекте. Сид
  // запускается отдельным процессом под tsx, и .env подхватывает тот же
  // модуль: второй способ чтения окружения здесь означал бы, что правило
  // «единственная точка» держится на честном слове.
  const local = env.APP_ENV === "local"

  const login = (env.APP_BOOTSTRAP_LOGIN ?? "owner").toLowerCase()
  const password = env.APP_BOOTSTRAP_PASSWORD
  if (password) {
    await prisma.user.upsert({
      where: { login },
      update: {},
      create: {
        login,
        name: env.APP_BOOTSTRAP_NAME ?? "Владелец",
        role: "admin",
        passwordHash: hashPassword(password),
      },
    })
    console.log(`Seed: учётная запись ${login} на месте`)
  } else {
    console.log("Seed: APP_BOOTSTRAP_PASSWORD не задан, учётка не создана")
  }

  if (!local) {
    console.log("Seed: APP_ENV=production, демо-данные пропущены")
    return
  }

  if ((await prisma.expense.count()) > 0) {
    console.log("Seed: расходы уже есть, демо-данные пропущены")
    return
  }

  const day = 24 * 60 * 60 * 1000
  const now = Date.now()
  await prisma.expense.createMany({
    data: [
      { title: "Подписка на трекер", category: CATEGORIES[0], amountMinor: 249000, date: new Date(now - 2 * day) },
      { title: "Монитор", category: CATEGORIES[1], amountMinor: 3199000, date: new Date(now - 9 * day) },
      { title: "Курьерская доставка", category: CATEGORIES[2], amountMinor: 45000, date: new Date(now - 14 * day) },
    ],
  })
  console.log("Seed: создано 3 демо-расхода")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
```

- [ ] **Шаг 2: Прогнать сид**

Run: `npx prisma db seed`
Expected: «Seed: учётная запись owner на месте», «Seed: создано 3 демо-расхода»

- [ ] **Шаг 3: Проверить руками**

Run: `npm run dev`, войти, открыть `/expenses`
Expected: три расхода, итог и доли по категориям. Остановить dev-сервер.

- [ ] **Шаг 4: Коммит**

```bash
git add prisma/seed.ts
git commit -m "feat: сид с демо-данными только для локального окружения"
```

---

### Задача 18: E2E-смоук

E2E не зависит от сида: данные создаются внутри теста. Иначе тест начнёт падать в тот день, когда кто-то поправит сид.

**Files:**
- Create: `tests/e2e/helpers.ts`, `tests/e2e/auth.spec.ts`, `tests/e2e/expenses.spec.ts`, `scripts/prepare-e2e-db.mjs`
- Уже создан в задаче 1: `tests/e2e/db-url.ts`

Осторожно с лимитом по адресу: весь прогон идёт с одного адреса, а
`BY_ADDRESS` допускает 30 неудач за 15 минут. Сценарии с неверным паролем
складываются, и при их росте прогон однажды упрётся в блокировку, уронив
тесты, которые к входу отношения не имеют. Если это случится — не поднимай
порог в `rate-limit.ts`, а разнеси сценарии или сбрасывай счётчик между
ними: порог там подобран для людей, а не для тестов.
- Modify: `package.json` (добавить `pretest:e2e`)

- [ ] **Шаг 1: `scripts/prepare-e2e-db.mjs`**

Скопировать из донора и заменить имя базы:

```bash
cp /Users/minas/projects/it.infrastructure/scripts/prepare-e2e-db.mjs scripts/
```

Открыть файл и заменить встречающееся имя базы `itinfra` на `apptemplate`. Если скрипт в доноре завязан на что-то, чего в шаблоне нет, — оставить в нём только применение миграций к тестовой базе.

- [ ] **Шаг 2: `package.json` — добавить в `scripts`**

```json
"pretest:e2e": "node scripts/prepare-e2e-db.mjs"
```

**Локатор сообщения об ошибке.** Next всегда рендерит собственный
`route announcer` с `role="alert"` — это его способ сообщать о смене
страницы скринридерам. Поэтому `page.getByRole("alert")` матчит два
элемента и падает на строгом режиме.

Сужать надо **областью, а не тегом**: announcer лежит вне формы, поэтому
`page.locator("form").getByRole("alert")` однозначен. Привязка к тегу
(`p[role="alert"]`) хрупкая: в `role-cell.tsx` ошибка внутри `<span>`, и при
смене тега тест либо упадёт, либо снова зацепит announcer.

**Синхронизация цикла неудачных попыток.** React 19 сбрасывает поля формы в
момент старта action. Если писать в поля быстрее, чем завершается
предыдущий запрос, сброс успевает стереть только что введённый пароль — в
действие уходит пустая строка, и тест видит «Укажи пароль» вместо ожидаемого
текста. Человек так печатать не может, это гонка автоматизатора. Перед
каждой итерацией дождись, пока кнопка снова станет доступной:

```ts
    await expect(page.getByRole("button", { name: "Войти" })).toBeEnabled()
```

- [ ] **Шаг 3: `tests/e2e/helpers.ts`**

```ts
import { expect, type Page } from "@playwright/test"
import { PrismaClient } from "@prisma/client"
import { hashPassword } from "../../lib/auth/password"
import { e2eDatabaseUrl } from "./db-url"

// Тот же адрес, что playwright.config задаёт серверу. Если бы каждый решал
// сам, тест писал бы в одну базу, а приложение читало из другой.
const prisma = new PrismaClient({
  datasources: { db: { url: e2eDatabaseUrl() } },
})

/** Учётная запись под конкретный тест. Логин уникален — тесты не мешают друг другу. */
export async function makeUser(
  role: "viewer" | "editor" | "admin",
  password = "test-password-1"
) {
  const login = `e2e-${role}-${Math.random().toString(36).slice(2, 10)}`
  await prisma.user.create({
    data: {
      login,
      name: `Тест ${role}`,
      role,
      passwordHash: hashPassword(password),
    },
  })
  return { login, password }
}

/** Вход через форму. Нужен почти каждому сценарию — держим в одном месте. */
export async function signIn(page: Page, login: string, password: string) {
  await page.goto("/login")
  await page.getByLabel("Логин").fill(login)
  await page.getByLabel("Пароль").fill(password)
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page).toHaveURL("/")
}

export { prisma }
```

- [ ] **Шаг 4: `tests/e2e/auth.spec.ts`**

```ts
import { expect, test } from "@playwright/test"
import { makeUser, prisma, signIn } from "./helpers"

test("неавторизованного перебрасывает на вход", async ({ page }) => {
  await page.goto("/expenses")
  await expect(page).toHaveURL(/\/login/)
})

test("верная пара пускает внутрь", async ({ page }) => {
  const user = await makeUser("editor")
  await page.goto("/login")
  await page.getByLabel("Логин").fill(user.login)
  await page.getByLabel("Пароль").fill(user.password)
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page).toHaveURL("/")
  await expect(page.getByTestId("env-badge")).toBeVisible()
})

test("неверный пароль не пускает и не выдаёт, есть ли такой логин", async ({
  page,
}) => {
  const user = await makeUser("viewer")
  await page.goto("/login")
  await page.getByLabel("Логин").fill(user.login)
  await page.getByLabel("Пароль").fill("не тот пароль")
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page.getByRole("alert")).toHaveText("Неверный логин или пароль")
})

// Отзыв сессии проверяется getSessionUser при каждом запросе. Без этого
// теста отметка sessionsValidFrom могла бы перестать работать незаметно:
// отключение выглядело бы сделанным, а человек продолжал бы работать.
test("отключение учётной записи выгоняет из уже открытой сессии", async ({
  page,
}) => {
  const victim = await makeUser("editor")
  await signIn(page, victim.login, victim.password)
  await expect(page).toHaveURL("/")

  await prisma.user.update({
    where: { login: victim.login },
    data: { status: "disabled", sessionsValidFrom: new Date() },
  })

  await page.goto("/expenses")
  await expect(page).toHaveURL(/\/login/)
})

// Ограничение попыток обязано быть заметным снаружи, иначе однажды его
// отключат правкой конфигурации и никто не узнает.
test("после серии неудач вход временно закрывается", async ({ page }) => {
  const victim = await makeUser("viewer")
  await page.goto("/login")
  for (let attempt = 0; attempt < 6; attempt++) {
    await page.getByLabel("Логин").fill(victim.login)
    await page.getByLabel("Пароль").fill(`не тот пароль ${attempt}`)
    await page.getByRole("button", { name: "Войти" }).click()
    await expect(page.getByRole("alert")).toBeVisible()
  }
  await expect(page.getByRole("alert")).toHaveText(/Слишком много попыток/)

  // Даже верный пароль теперь не пускает — блокировка про логин, а не про
  // конкретную попытку.
  await page.getByLabel("Пароль").fill(victim.password)
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page.getByRole("alert")).toHaveText(/Слишком много попыток/)
})

// Забыть requireUser на новой странице легко, а заметить нечем: экран
// просто откроется тому, кому не должен. Этот тест обходит все маршруты
// навигации и ловит пропущенную проверку на любом из них.
const GUARDED = [
  { path: "/", min: "viewer" },
  { path: "/expenses", min: "viewer" },
  { path: "/users", min: "admin" },
  { path: "/audit", min: "admin" },
] as const

test("без сессии ни один защищённый маршрут не открывается", async ({
  page,
}) => {
  for (const route of GUARDED) {
    await page.goto(route.path)
    await expect(page, `маршрут ${route.path} без сессии`).toHaveURL(/\/login/)
  }
})

test("viewer не открывает то, что требует admin", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)
  for (const route of GUARDED.filter((r) => r.min === "admin")) {
    await page.goto(route.path)
    await expect(page, `маршрут ${route.path} для viewer`).toHaveURL("/")
  }
})

// При лимите в пять попыток потеря логина после опечатки в пароле
// заставляет перенабирать его каждый раз — и упираться в блокировку
// быстрее, чем нужно.
test("после неудачной попытки логин остаётся в поле", async ({ page }) => {
  const user = await makeUser("viewer")
  await page.goto("/login")
  await page.getByLabel("Логин").fill(user.login)
  await page.getByLabel("Пароль").fill("не тот пароль")
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page.getByRole("alert")).toBeVisible()
  await expect(page.getByLabel("Логин")).toHaveValue(user.login)
})

test("не-admin не открывает журнал и пользователей", async ({ page }) => {
  const user = await makeUser("editor")
  await page.goto("/login")
  await page.getByLabel("Логин").fill(user.login)
  await page.getByLabel("Пароль").fill(user.password)
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page).toHaveURL("/")

  await page.goto("/users")
  await expect(page).toHaveURL("/")
  await page.goto("/audit")
  await expect(page).toHaveURL("/")
})
```

- [ ] **Шаг 5: `tests/e2e/expenses.spec.ts`**

```ts
import { expect, test } from "@playwright/test"
import { makeUser, prisma, signIn } from "./helpers"

test("editor заводит расход, и он попадает в журнал аудита", async ({ page }) => {
  const user = await makeUser("editor")
  await signIn(page, user.login, user.password)

  const title = `Тестовый расход ${Date.now()}`
  await page.goto("/expenses")
  await page.getByLabel("Назначение").fill(title)
  await page.getByLabel("Сумма").fill("1 234,56")
  await page.getByRole("button", { name: "Добавить" }).click()

  await expect(page.getByText(title)).toBeVisible()
  await expect(page.getByText("1 234,56 ₽").first()).toBeVisible()

  const created = await prisma.expense.findFirst({ where: { title } })
  expect(created?.amountMinor).toBe(123456)

  const audit = await prisma.auditLog.findFirst({
    where: { entity: "Expense", entityId: created!.id },
  })
  expect(audit?.actor).toBe(user.login)
})

test("viewer не видит формы добавления", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)
  await page.goto("/expenses")
  await expect(page.getByRole("button", { name: "Добавить" })).toHaveCount(0)
})

test("сумма-мусор отклоняется с внятным текстом", async ({ page }) => {
  const user = await makeUser("editor")
  await signIn(page, user.login, user.password)
  await page.goto("/expenses")
  await page.getByLabel("Назначение").fill("Мусорная сумма")
  await page.getByLabel("Сумма").fill("много")
  await page.getByRole("button", { name: "Добавить" }).click()
  await expect(page.getByRole("alert")).toHaveText("Сумма не похожа на число")
})
```

- [ ] **Шаг 6: Завести базу для e2e**

```bash
createdb apptemplate_e2e
```
Прописать её в `.env` как `DATABASE_URL_E2E`.

- [ ] **Шаг 7: Прогнать e2e**

Run: `npx playwright install chromium && npm run test:e2e`
Expected: PASS, 12 тестов

- [ ] **Шаг 8: Полная проверка фазы**

Run: `npm run format && npm run lint && npm run typecheck && npm run test`
Expected: всё зелёное

- [ ] **Шаг 9: Коммит**

```bash
git add tests/e2e scripts/prepare-e2e-db.mjs package.json
git commit -m "test: e2e-смоук входа, прав и образцовой фичи"
```

---

**Контрольная точка фазы 1.** Приложение работает локально: вход, роли, аудит, образцовая фича, главная с плашкой. Дальше — правила и документы.

---

# ФАЗА 2 — Правила и документы

Итог фазы: любой агент — Claude Code, Cursor, Codex — открыв репозиторий, читает одни и те же правила и понимает, что этому приложению нужно.

---

### Задача 19: `AGENTS.md` — единственный текст правил

**Files:**
- Create: `AGENTS.md`

Автоблок Next.js (`BEGIN:nextjs-agent-rules` … `END:nextjs-agent-rules`) появится в файле сам при первой сборке и живёт отдельно от правил — писать его руками не нужно, затирать тоже.

- [ ] **Шаг 1: Написать файл целиком**

`AGENTS.md`:

```markdown
# apptemplate — правила работы

Внутреннее приложение. Его развивают доменные специалисты, не разработчики,
через ИИ-агента. Эти правила обязательны для каждой сессии.

Это **единственный** текст правил проекта. `CLAUDE.md` — указатель на него,
`.cursor/rules/project.mdc` — тоже. Копий нет: две копии расходятся, и через
полгода никто не знает, какая настоящая.

## Bootstrap-Only Instructions

<!-- BOOTSTRAP_ONLY_START -->
Этот блок существует только для свежей установки из шаблона. Если репозиторий
ещё не превращён в реальный проект:

- прочитай `README.md` и `CHECKLIST.md` до любой работы над кодом;
- проведи установку по `docs/commands/onboarding.md` — в Claude Code и Cursor
  она же доступна как `/onboarding`;
- ответы записывай в `CHECKLIST.md`, а не в этот файл;
- в конце установки удали этот блок целиком из `AGENTS.md` и парный ему из
  `CLAUDE.md`.
<!-- BOOTSTRAP_ONLY_END -->

## Контур один, и он боевой

Ветка `main` — это production. Каждый merge в неё уезжает к живым людям с
настоящими данными.

Отдельного контура, где можно ломать бесплатно, нет. Слова «песочница» в этом
проекте тоже нет: оно обещает безопасность, которой не существует.

Что стоит между правкой и живой системой:

1. проверки, которые ты прогоняешь перед коммитом;
2. CI-гейт: красный прогон на контур не попадает;
3. ежедневная резервная копия базы и возможность отката кода.

Третий пункт — уже после аварии. Первые два — до.

## Что этому приложению нужно

`CHECKLIST.md` — источник правды о возможностях приложения. Его ledger
управляет работой:

- строка `absent` — не строй это, пока владелец не попросит;
- строки нет вообще — считается `absent`, спроси;
- строка `removed` — это удаляли сознательно, **не возвращай**.

Мёртвый код, забытая миграция и упоминание в документе — не заказ на фичу.
Увидел расхождение между ledger и кодом — сообщи, не достраивай.

Долговременные решения по проекту пишутся в `CHECKLIST.md` и `docs/`,
а не в этот файл.

## Жёсткие рамки

- Стек только такой: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
  + Prisma + PostgreSQL. Никаких других фреймворков, сборщиков, ORM и
  CSS-подходов.
- Новые зависимости ставятся **без согласований**. Но рамки стека выше этого
  права: другой UI-библиотеки, ORM, сборщика или CSS-подхода в проекте не
  появляется. Сначала посмотри, решается ли задача стандартной библиотекой
  или уже установленным.
- Деплой, миграции, работа с сервером и секретами — обычная работа, не
  «чувствительные операции для разработчика». Разработчика в проекте нет.

## Процесс разработки

- Любая новая функциональность или изменение поведения начинается с
  проектирования: спека → план → реализация. Не пиши код фичи без
  утверждённого дизайна — даже «простой».
  В Claude Code это скилл `brainstorming`; в других агентах — тот же порядок
  руками: сначала письменный дизайн и согласие владельца, потом код.
- Мелкие правки (опечатка, текст на кнопке) — без полного цикла, но через
  обычные проверки перед коммитом.
- Спеки живут в `docs/superpowers/specs/`, планы — в `docs/superpowers/plans/`.
- Образцовая фича — `app/expenses/`. Она показывает все паттерны разом:
  server component на странице, server action с `FormState` и Zod, деньги
  целыми копейками, даты в московской зоне, проверку роли, запись в аудит,
  чистый расчёт в `lib/domain/expenses.ts` с unit-тестами, e2e-смоук.
  Новые фичи строй по этому образцу.

## Структура каталогов

- `app/<раздел>/` — страницы, layout'ы и server actions раздела.
- `components/ui/` — только компоненты shadcn, руками не редактируются.
- `components/` (вне `ui/`) — переиспользуемые композиции из примитивов.
  Данные попадают в них только через пропсы.
- Ширина основного содержимого страницы — только через
  `components/page-main.tsx` (`<PageMain>`), свой `<main>` не заводится.
- `lib/domain/` — чистая доменная логика: расчёты, деньги, даты, агрегации.
  Без React, без Prisma, без I/O. Обязательные unit-тесты рядом с кодом.
- `lib/auth/` — пароли, токен, сессия, кука, ограничение попыток, аудит.
- `lib/db.ts` — единственная точка доступа к Prisma в коде приложения.
  Standalone-скрипты вроде `prisma/seed.ts` — допустимое исключение.
- `lib/env.ts` — единственное место, где читается окружение **в коде
  приложения**. `process.env` в модулях `app/`, `lib/` и `components/` не
  используется.

  Обвязка, работающая вне приложения, живёт по другому правилу и читает
  окружение сама: `playwright.config.ts`, `tests/e2e/db-url.ts`,
  `scripts/*.mjs`. Причина не в удобстве: `lib/env.ts` проверяет весь набор
  переменных разом, и подготовка тестовой базы, которой нужен только адрес,
  падала бы из-за незаданного `APP_AUTH_SECRET`. Обвязка запускается до
  того, как приложение вообще существует.

  Отдельное исключение внутри приложения одно — `NODE_ENV` в `lib/db.ts`:
  его задаёт инструмент сборки, а не `.env`, и в схеме конфигурации ему
  нечего делать.

  Standalone-скрипты приложения (`prisma/seed.ts`) под это исключение **не**
  попадают: они часть приложения и читают окружение через `lib/env.ts`.
- `lib/integrations/<имя>` — клиенты внешних систем; режимы mock/fixture
  выбираются через env. Сети в dev, e2e и CI нет.
- `prisma/` — схема, миграции, сид.
- `tests/e2e/` — Playwright-смоук.
- `docs/commands/` — тексты команд; `docs/superpowers/` — спеки, планы,
  runbooks.

## Мутации данных

- Мутации — только через server actions с сигнатурой
  `(prevState: FormState, formData: FormData) => Promise<FormState>`.
- Вход разбирается схемой Zod, а не чтением `formData.get` по месту.
- Ожидаемые ошибки (валидация, отказ по правилу) **не бросаются** —
  возвращаются как `{ error: string }`, форма показывает их через
  `useActionState`.
- Неожиданные сбои ловит глобальный `app/error.tsx` (в этой версии Next
  используется `unstable_retry`, не `reset`). Сбой самого корневого лейаута
  ловит `app/global-error.tsx` — `app/error.tsx` туда не достаёт.
- В любом `try/catch` вокруг кода Next первой строкой обработчика идёт
  `unstable_rethrow(e)` из `next/navigation`. Next сообщает управляющими
  исключениями — «маршрут обязан быть динамическим», `redirect`, `notFound`.
  Широкий `catch` их съедает: страница молча становится статической и
  начинает отдавать одну и ту же сессию всем, либо переход просто не
  происходит. Наружу должны выходить только настоящие сбои.
- После успешной мутации — `revalidatePath(...)`.
- Вместе с ошибкой форма получает обратно введённое (`values` в `FormState`),
  кроме паролей. Если поле физически не может показать неверное значение
  (так устроен `type="date"`), введённое эхом идёт в текст ошибки: иначе
  человек видит пустое поле и сообщение, которому нечего пояснять. React сбрасывает неконтролируемые поля после server action,
  и без этого одна опечатка заставляет набирать форму заново. Полю нужен
  `key`, привязанный к значению: `defaultValue` применяется только при
  монтировании. Это касается и `Select`, и не только форм: строка таблицы
  после `revalidatePath` не размонтируется, и контрол в ней получает новое
  значение по умолчанию, не обновляя показанное.
- Каждая мутация данных пишется в журнал аудита через
  `writeAudit` из `lib/auth/audit.ts`.

## База данных

- Схему меняем только через `prisma/schema.prisma` +
  `npx prisma migrate dev --name <слаг>`.
- Применённые миграции не редактируются — только новая миграция.
- **Деструктивная миграция** (удаление таблицы или колонки с данными) — явно
  предупреди владельца до применения и отметь это в описании изменений.
  Это единственная по-настоящему опасная авария в проекте: откат кода её не
  отменяет, спасает только резервная копия.
- Даты в базе — `@db.Timestamptz(3)`. В интерфейсе — через `formatDate` и
  `formatDateTime` из `lib/domain/dates.ts` (московская зона).
- Деньги — всегда целые копейки (`amountMinor: Int`). Форматирование только
  `formatMoney`, разбор пользовательского ввода только `parseMoneyToMinor`
  (оба из `lib/domain/money.ts`). Никаких float для денег.
- Колонка `Int` — это `int4` в PostgreSQL: предел `MAX_AMOUNT_MINOR`,
  примерно 21,47 млн ₽. Server action, принимающий сумму, обязан проверить
  её по этой константе и вернуть ошибку формы. Без проверки сумма проходит
  разбор и падает в базе ошибкой драйвера, которую специалисту читать нечем.
  Нужны суммы больше — это `BigInt` в схеме и отдельное решение владельца;
  `BigInt` нельзя передавать в клиентские компоненты, форматируй на сервере.

## Доступ и безопасность

- Роли по рангу: `viewer` < `editor` < `admin`.
- Каждая страница и каждый server action проверяют роль через
  `requireUser` / `requireRole` из `lib/auth/session.ts`. Ad-hoc проверок нет.
- `requireRole` при нехватке прав делает `redirect`, а не возвращает ошибку
  формы, — и в server action тоже. Это осознанно: действие, до которого
  дошли без прав, означает, что интерфейс обошли, и правильный ответ —
  вернуть человека туда, куда ему можно, а не объяснять отказ. Отказ при
  этом попадает в серверный лог и виден через `/logs`.
- Секреты, пароли и токены никогда не попадают в логи, тексты ошибок,
  e2e-фикстуры и сиды. Сиды — только синтетика.
- Демо-данные создаются только при `APP_ENV=local`. На боевом контуре
  выдуманные записи кто-нибудь примет за настоящие.

## Тесты

- Чистая логика в `lib/domain/` и `lib/auth/` — обязательные unit-тесты
  (Vitest), файл `*.test.ts` рядом с кодом. Сначала тест, потом код.
- Ключевые пользовательские сценарии — e2e-смоук в `tests/e2e/` (Playwright).
  При добавлении фичи добавь или обнови смоук её главного сценария.
  E2e-тесты не зависят от сида — данные создаются внутри теста.
- **Unit-тесты на React-компоненты и страницы запрещены** — их роль
  выполняет e2e.

## Интерфейс

1. Компоненты — только shadcn/ui: `npx shadcn@latest add <имя>` или
   композиции из уже установленных примитивов. Другие UI-библиотеки
   запрещены.
2. Если компонент есть в реестре — установи его. Писать самописные аналоги
   кнопок, диалогов, форм и таблиц запрещено.
3. Стили — только Tailwind-классы и токены темы (CSS-переменные из
   `app/globals.css`). Inline-стили и CSS-модули запрещены.
4. Цвета — только семантические токены (`bg-primary`,
   `text-muted-foreground`, `border-border`, `--chart-1…5`). Raw-палитра
   (`text-red-500`), `#hex` и литеральные цветовые функции (`oklch(…)`,
   `rgb(…)`) запрещены. **Запрет проверяется линтером**, а не только
   дисциплиной. Ручные `dark:`-переопределения цветов не нужны: семантические
   токены темизируются сами.
5. Иконки — только `lucide-react`. Графики — только shadcn charts.
6. Примитивы проекта — **Base UI** (`@base-ui/react`, стиль `base-mira`),
   НЕ Radix. Примеры из обучающих данных почти всегда Radix-эпохи, не копируй
   их дословно: `asChild` в Base UI не существует, вместо него проп `render`
   (`<Button render={<a href="…" />}>`), а `Button` в роли ссылки требует
   `nativeButton={false}` — иначе Base UI бросает ошибку, видную только в
   консоли живого браузера.
7. Не пиши компоненты shadcn по памяти. Сверяйся с реестром:
   `npx shadcn@latest docs <component>`, `search`, `view`. Индекс
   документации: https://ui.shadcn.com/llms.txt
8. Нужного компонента в реестре нет — сделай композицию из примитивов и
   запиши её в раздел «Разрешённые исключения» ниже.

### Процесс работы над интерфейсом

- Сложные страницы: сначала план — структура страницы и список компонентов
  реестра, потом код.
- Собирай страницы из блоков-секций, а не одним полотном.
- У каждого списка есть пустое состояние. Таблица из одних заголовков
  читается как поломка, и на свежем контуре это первое, что видит человек.
  Одна строка, отличающая «пусто» от «сломано», обязательна.
- Наращивай вертикальными срезами: один роут → его layout → один работающий
  экран → следующий срез.
- После каждого изменения: `npm run typecheck` и `npm run lint`, затем
  проверка в браузере — обе темы, мобильная ширина, чистая консоль. Часть
  ошибок видна только в живом браузере.

### Разрешённые исключения

(пока пусто)

## Языковые конвенции

- Интерфейс приложения — на русском.
- Код, идентификаторы, имена файлов — на английском.
- Коммиты — conventional commits (`feat:`, `fix:`, `chore:`, `docs:`),
  описание на русском.

## Проверки перед любым коммитом

```bash
npm run format && npm run lint && npm run typecheck && npm run test
```

Их же прогоняет CI, и красный прогон на контур не пускает. Обходить проверки
локально бессмысленно: сломанное просто не доедет, а `main` останется с
плохим коммитом.

## Доставка

Ветвление: `feature/<слаг>` → проверки → `git merge --no-ff` в `main` →
push → деплой. Один коммит в `main` — одна доставка и одна точка отката.

Доставка только командами. Не изобретай процесс деплоя заново:

| Команда | Что делает | Текст |
|---|---|---|
| `/onboarding` | установка с нуля | `docs/commands/onboarding.md` |
| `/ship` | доставить на контур | `docs/commands/ship.md` |
| `/status` | состояние контура | `docs/commands/status.md` |
| `/logs` | логи контура | `docs/commands/logs.md` |
| `/rollback` | вернуть предыдущую доставку | `docs/commands/rollback.md` |

В Claude Code и Cursor это слэш-команды. В других агентах открой файл из
правой колонки и выполни его шаги.

**Код и данные откатываются по-разному:**

| Что сломалось | Как чиним | Что теряем |
|---|---|---|
| Экран, расчёт, отчёт | `/rollback` — вернуть код и передеплоить | ничего |
| Данные (миграция удалила, синк затёр) | восстановить вчерашний дамп | день работы |

Первый случай — почти всё, что бывает на практике: минуты и без потерь.
Перед восстановлением дампа **обязательно снять дамп испорченного
состояния**, иначе разбирать причину будет не на чем.
```

- [ ] **Шаг 2: Коммит**

```bash
git add AGENTS.md
git commit -m "docs: правила работы для агентов"
```

---

### Задача 20: Указатели для Claude Code и Cursor

**Files:**
- Create: `CLAUDE.md`, `.cursor/rules/project.mdc`

- [ ] **Шаг 1: `CLAUDE.md`**

```markdown
# apptemplate

**Правила проекта — в `AGENTS.md`. Прочитай его целиком перед любой работой.**

Это указатель, а не копия: копии расходятся, и через полгода никто не знает,
какая настоящая.

## Что есть только в Claude Code

- **Скиллы** в `.claude/skills/`: `brainstorming` (вход в любую новую
  функциональность), `writing-plans`, `executing-plans`,
  `test-driven-development`, `systematic-debugging`, `shadcn`.
- **Слэш-команды** в `.claude/commands/` — обёртки над `docs/commands/`.
- **MCP-сервер `shadcn`** (`.mcp.json`), статус — через `/mcp`. Если MCP
  недоступен, работают команды CLI: `npx shadcn@latest docs <component>`.

## Bootstrap-Only Instructions

<!-- BOOTSTRAP_ONLY_START -->
Свежая установка из шаблона: начни с `/onboarding`. Порядок — в
`docs/commands/onboarding.md`, вопросы записываются в `CHECKLIST.md`.
В конце установки удали этот блок и парный ему в `AGENTS.md`.
<!-- BOOTSTRAP_ONLY_END -->
```

- [ ] **Шаг 2: `.cursor/rules/project.mdc`**

```markdown
---
description: Правила проекта
alwaysApply: true
---

Правила проекта — в `AGENTS.md` в корне репозитория. Прочитай его целиком
перед любой работой: там рамки стека, структура каталогов, паттерн мутаций,
правила тестов и интерфейса, порядок доставки.

Что этому приложению нужно — в `CHECKLIST.md`. Строки нет в его ledger —
значит возможности нет, и строить её без решения владельца не нужно.

Команды (`/onboarding`, `/ship`, `/status`, `/logs`, `/rollback`) —
в `.cursor/commands/`, их полные тексты — в `docs/commands/`.
```

- [ ] **Шаг 3: Коммит**

```bash
git add CLAUDE.md .cursor/rules/project.mdc
git commit -m "docs: указатели на AGENTS.md для Claude Code и Cursor"
```

---

### Задача 21: `CHECKLIST.md` — анкета и ledger

**Files:**
- Create: `CHECKLIST.md`

- [ ] **Шаг 1: Написать файл**

```markdown
# Что нужно этому приложению

Этот файл — запись решений о проекте. Агент заполняет его при установке и
поддерживает дальше.

**Агенту:** задавай вопросы ниже по-русски, продуктовым языком, и записывай
ответы сюда по ходу. Не начинай работу над функциональностью, пока не
заполнены разделы «Приложение» и «Первая версия».

**Владельцу:** это запись того, что решили про твой проект. Если здесь
что-то неверно — скажи: агент считает этот файл источником правды.

Ячейки ответов держат `_не отвечено_`, пока вопрос не задан, и `н/д`, когда
вопрос к этому проекту неприменим. Разделы не удаляются, даже если все их
строки — `н/д`: другие документы ссылаются на них по названию.

**Состояние установки:** `не начата`
<!-- не начата | идёт | завершена ГГГГ-ММ-ДД -->

---

## Приложение

| Вопрос | Ответ |
|---|---|
| Название приложения и слаг | `_не отвечено_` |
| Адрес репозитория | `_не отвечено_` |
| Кто им пользуется | `_не отвечено_` |
| Какую задачу оно решает | `_не отвечено_` |
| Первый сквозной сценарий, который должен работать | `_не отвечено_` |

## Первая версия

Отметь то, что нужно первой версии. Строку ниже заполни в любом случае,
даже если ничего не отмечено: иначе следующая сессия не отличит «спросили,
и ответ был нет» от «не спрашивали».

- [ ] Учётные записи и вход (в шаблоне уже есть)
- [ ] Роли и разграничение прав (в шаблоне уже есть)
- [ ] Данные, переживающие перезапуск (в шаблоне уже есть)
- [ ] Загрузка файлов или изображений
- [ ] Внешние интеграции (какие: `_не отвечено_`)
- [ ] Задачи по расписанию
- [ ] Почтовые или мессенджер-уведомления
- [ ] Отчёты и выгрузки

| Вопрос | Ответ |
|---|---|
| Чего первая версия делать **не** должна | `_не отвечено_` |

## Контур

| Вопрос | Ответ |
|---|---|
| Адрес боевого контура | `_не отвечено_` |
| Порт на сервере | `_не отвечено_` |
| Имя базы данных | `_не отвечено_` |
| Кто получает доступ к контуру | `_не отвечено_` |

## Решает агент — у владельца не спрашивать

Владелец отвечает за продукт, не за инженерию. Это решения агента:

- структура файлов, имена, состав компонентов, границы модулей;
- библиотеки в рамках стека;
- где проходит граница тестов: e2e для сквозных сценариев, unit для чистых
  правил;
- схема данных и форма миграций;
- вёрстка и композиция экранов внутри правил интерфейса.

## Что приложение умеет

Агент обновляет таблицу при каждом добавлении или удалении возможности.
Каждая строка держит ровно одно состояние:

- `included` — есть и работает;
- `available` — частично есть, но пользоваться нельзя; в примечании сказано,
  чего именно не хватает;
- `absent` — этого в проекте нет. Строить только после просьбы владельца;
- `removed` — удалено сознательно при установке. **Не возвращать.**

Возможности без строки считаются `absent`. Добавляй строку, а не догадку.

| Возможность | Состояние | Примечание |
|---|---|---|
| Вход по логину и паролю | `included` | scrypt из `node:crypto`, ограничение попыток по логину и по адресу, выровненное время отказа |
| Роли viewer / editor / admin | `included` | `requireUser` / `requireRole`, отказ пишется в серверный лог |
| Отключение учётной записи | `included` | закрывает вход и отзывает уже выданные сессии; удаления пользователей нет намеренно |
| Журнал аудита | `included` | пишется при каждой мутации, экран для admin |
| Образцовый раздел «Расходы» | `included` | **удалить**, когда появится первая настоящая фича |
| Ежедневная резервная копия базы | `available` | cron заводит провижинер; сам скрипт появляется в задаче 24, до неё в шаблоне кода копирования нет |
| Отслеживание ошибок внешним сервисом | `absent` | решено не брать: `app/error.tsx` и `/logs` |
| Загрузка файлов и медиа | `absent` | |
| Платежи | `absent` | |
| Внешние интеграции | `absent` | появятся в `lib/integrations/` с режимом mock/fixture |
| Задачи по расписанию | `absent` | |
| Почтовые уведомления | `absent` | |

## Известный технический долг

Не мешает работать, но однажды придётся закрыть. Здесь, а не в головах.

| Что | Когда всплывёт |
|---|---|
| Конфигурация Prisma живёт в `package.json#prisma` | Prisma 7 потребует отдельный `prisma.config.ts`. Сейчас версия зафиксирована на шестой линейке, и заводить второй файл конфигурации преждевременно |
| Счётчики попыток входа живут в памяти процесса | Перезапуск их обнуляет. Пока контур один и процесс один — это и есть счётчик контура; при нескольких процессах понадобится общее хранилище |
| `AuditLog.actor` — логин строкой, без связи с `User` | Появится переименование логинов — журнал разойдётся с реальностью |

## Проверки окружения

Агент проверяет при установке, у владельца не спрашивает.

- [ ] `git`, Node.js 26, PostgreSQL 18, `gh` установлены и рабочих версий
- [ ] `git remote -v` проверен, шаблонный origin отвязан
- [ ] `.env` создан из `.env.example`, `APP_AUTH_SECRET` сгенерирован
- [ ] Миграции применены, приложение поднимается локально
- [ ] Контур отвечает, первый деплой прошёл

## После установки

- [ ] Ответы выше заполнены, состояние установки — `завершена ГГГГ-ММ-ДД`
- [ ] Переименование с шаблонных идентификаторов (`apptemplate`,
      `app-template`) выполнено по всем владеющим источникам
- [ ] Блоки `Bootstrap-Only Instructions` удалены из `AGENTS.md` и `CLAUDE.md`
- [ ] Владельцу названы: адрес контура, его учётная запись, что осталось
      сделать руками
```

- [ ] **Шаг 2: Коммит**

```bash
git add CHECKLIST.md
git commit -m "docs: анкета проекта и реестр возможностей"
```

---

### Задача 22: `README.md` и `ONBOARDING.md`

`README.md` — точка входа для агентов без слэш-команд. Свежий установщик может не прочитать `AGENTS.md`, поэтому промпт для вставки лежит здесь.

**Files:**
- Create: `README.md`, `ONBOARDING.md`

- [ ] **Шаг 1: `README.md`**

```markdown
# app-template

Стартовое приложение: стек, правила для ИИ-агентов и боевой контур из
коробки. Из него делается новое внутреннее приложение.

**Стек:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Prisma
+ PostgreSQL. Развёртывание — pm2 и nginx на общем VPS, доставка — GitHub
Actions при merge в `main`.

## Как развернуть новое приложение

### Шаг 1. Владелец создаёт репозиторий

Руками, в профиле `webkoth`: пустой репозиторий с именем будущего приложения
и роль `admin` специалисту. Права `admin` нужны, чтобы установка сама
завела секреты Actions и ключ деплоя.

### Шаг 2. Специалист клонирует шаблон

```bash
git clone https://github.com/webkoth/app-template <имя-приложения>
cd <имя-приложения>
```

### Шаг 3. Специалист открывает папку в своём агенте и запускает установку

**Claude Code или Cursor** — слэш-команда:

```
/onboarding
```

**Codex, Claude Desktop и любой другой агент** — вставь этот промпт:

```text
Это свежая установка из шаблона app-template. Прочитай README.md,
CHECKLIST.md и AGENTS.md, затем выполни docs/commands/onboarding.md шаг за
шагом, разговаривая со мной по-русски.

Считай это новым проектом, а не работой над шаблоном: проверь git remote,
отвяжи шаблонный origin и добавь мой репозиторий, когда я дам ссылку.
Анкету CHECKLIST.md заполни моими ответами до начала работы над кодом.
После установки удали блоки Bootstrap-Only из AGENTS.md и CLAUDE.md.
```

Дальше всё делает агент: ставит недостающий софт, заводит локальную базу,
переименовывает шаблон, перепривязывает репозиторий, поднимает контур на
сервере, настраивает автодеплой и делает первую доставку.

## Что где лежит

| Файл | Зачем |
|---|---|
| `AGENTS.md` | правила работы — единственная копия |
| `CLAUDE.md`, `.cursor/rules/` | указатели на `AGENTS.md` |
| `CHECKLIST.md` | что нужно этому приложению; реестр возможностей |
| `ONBOARDING.md` | гайд для нового человека в команде |
| `docs/commands/` | тексты команд `/onboarding`, `/ship`, `/status`, `/logs`, `/rollback` |
| `docs/superpowers/` | спеки, планы, runbooks |
| `scripts/server/provision.sh` | то, что ставится на VPS как `app-provision` |

## Работа над самим шаблоном

Если ты правишь шаблон, а не устанавливаешь его: `CHECKLIST.md` остаётся
незаполненным — его ответы уехали бы в каждую будущую установку. Исключение
— реестр возможностей: он всегда описывает текущее состояние шаблона.
```

- [ ] **Шаг 2: `ONBOARDING.md`**

```markdown
# Добро пожаловать

Это приложение развивают доменные специалисты через ИИ-агента. Разработчика
в проекте нет: последнее слово по любому изменению — за владельцем.

## Три вещи, которые важно знать сразу

**1. Контур один, и он боевой.** Ветка `main` — это production. Всё, что
туда попадает, видят живые люди. Отдельного места, где можно ломать
бесплатно, нет.

**2. Работа над фичей начинается со слов «хочу сделать …».** Запустится
проектирование: сначала письменный дизайн, потом план, потом код. Это не
бюрократия — на боевом контуре цена непродуманной правки выше цены получаса
на дизайн.

**3. Доставка — командой `/ship`.** Не проси агента «запушить» или
«задеплоить»: процесс уже описан, и обход шагов ломает именно те проверки,
которые стоят между тобой и живой системой.

## Команды

| Команда | Когда |
|---|---|
| `/onboarding` | настройка машины с нуля |
| `/ship` | доставить сделанное на контур |
| `/status` | жив ли контур, когда была последняя доставка и копия |
| `/logs` | что происходит на контуре прямо сейчас |
| `/rollback` | вернуть предыдущую доставку, если сломалось |

В Claude Code и Cursor это слэш-команды. В других агентах открой
соответствующий файл в `docs/commands/` и попроси выполнить его шаги.

## Если что-то сломалось

Сначала пойми, что именно:

- **сломался экран, расчёт, отчёт** — это код. `/rollback` вернёт
  предыдущую доставку за минуты и без потерь;
- **пропали или испортились данные** — это база. Откат кода не поможет,
  нужна вчерашняя резервная копия. Скажи об этом агенту сразу: перед
  восстановлением копии нужно снять дамп испорченного состояния, иначе
  разбирать причину будет не на чем.

## Где искать ответы

- `AGENTS.md` — как здесь работают. Тот же текст видно на главной странице
  приложения.
- `CHECKLIST.md` — что это приложение умеет и чего в нём сознательно нет.
- `docs/superpowers/specs/` — почему сделано именно так.
```

- [ ] **Шаг 3: Коммит**

```bash
git add README.md ONBOARDING.md
git commit -m "docs: README со стартовым промптом и гайд для нового человека"
```

---

### Задача 23: Скиллы, настройки и MCP

**Files:**
- Create: `.claude/skills/`, `.claude/settings.json`, `.mcp.json`

- [ ] **Шаг 1: Перенести скиллы**

```bash
mkdir -p .claude
cp -R /Users/minas/projects/finflow/.claude/skills .claude/skills
```

В шаблон переносятся: `brainstorming`, `writing-plans`, `executing-plans`,
`test-driven-development`, `systematic-debugging`, `shadcn`.

- [ ] **Шаг 2: Убрать из скиллов чужой процесс доставки**

Скиллы внешние, но два из них содержат **инструкции агенту**, а не просто
упоминания донора, и эти инструкции противоречат шаблону. Оставить их —
значит получить агента, который отменяет решения владельца, не заметив.

`.claude/skills/writing-plans/SKILL.md`, строка 16:

```markdown
**Context:** Work happens in `feature/*` branches; delivery goes through the /ship command (see AGENTS.md).
```

`.claude/skills/executing-plans/SKILL.md`, строка 14:

```markdown
**Note:** This is the standard plan-execution skill for this project. Follow the plan task-by-task with the checkpoints below.
```

строка 36:

```markdown
- Follow the delivery process from AGENTS.md — use the /ship command to deliver to the contour
```

строка 37:

```markdown
- Do NOT merge feature branches into `main` outside /ship: the contour is live, and /ship is what runs the checks
```

строка 70:

```markdown
**Completion:** project checks + /ship (see AGENTS.md); the contour is production, there is no second environment
```

Что здесь исправляется по существу:

- **`/request-prod` в шаблоне нет.** Это была команда на релиз через одобрение
  разработчика — ровно тот ограничитель, который снят по решению владельца.
  Скилл предписывал агенту ей пользоваться.
- **«dev environment» не существует.** Контур один и он боевой; фраза
  возвращала бы двухконтурную модель, которой здесь нет.
- **`CLAUDE.md` здесь указатель**, а правила — в `AGENTS.md`. Отсылка не туда
  привела бы агента к файлу из десяти строк.
- **Упоминания `finflow`** — чужой проект.

Остальное содержимое скиллов не трогать: оно универсально.

- [ ] **Шаг 3: `.claude/settings.json`**

- [ ] **Шаг 2: `.claude/settings.json`**

`webkoth/apptemplate` в правилах `gh` — плейсхолдер, который заменяется на
шаге переименования при установке.

```json
{
  "permissions": {
    "allow": [
      "Bash(npm run lint)",
      "Bash(npm run typecheck)",
      "Bash(npm run test)",
      "Bash(npm run test:*)",
      "Bash(npm run format)",
      "Bash(npm run format:check)",
      "Bash(npm run build)",
      "Bash(npm run dev:*)",
      "Bash(npx prisma generate)",
      "Bash(npx prisma migrate dev:*)",
      "Bash(npx prisma migrate deploy)",
      "Bash(npx prisma db seed)",
      "Bash(npx shadcn@latest add:*)",
      "Bash(npx playwright test:*)",
      "Bash(git status)",
      "Bash(git diff:*)",
      "Bash(git log:*)",
      "Bash(git add:*)",
      "Bash(git commit:*)",
      "Bash(git switch:*)",
      "Bash(git pull:*)",
      "Bash(git merge:*)",
      "Bash(git push:*)",
      "Bash(git fetch:*)",
      "Bash(git branch:*)",
      "Bash(git revert:*)",
      "Bash(gh run list:*)",
      "Bash(gh run view:*)",
      "Bash(gh run watch:*)",
      "Bash(gh auth status)",
      "Bash(gh api user:*)",
      "Bash(gh api repos/webkoth/apptemplate:*)",
      "Bash(node scripts/onboarding-check.mjs)",
      "Bash(node scripts/build-info.mjs)"
    ]
  }
}
```

Правил `ssh` в списке нет намеренно: адрес сервера появляется только при
установке, и разрешение выдаётся тогда же.

- [ ] **Шаг 4: `.mcp.json`**

```json
{
  "mcpServers": {
    "shadcn": {
      "command": "npx",
      "args": ["shadcn@latest", "mcp"]
    }
  }
}
```

- [ ] **Шаг 5: Коммит**

```bash
git add .claude .mcp.json
git commit -m "chore: скиллы, разрешения и MCP-сервер shadcn"
```

---

**Контрольная точка фазы 2.** Любой агент читает одни правила. Главная страница показывает `AGENTS.md` и `CHECKLIST.md`. Дальше — доставка.

---

# ФАЗА 3 — Доставка и установка

Итог фазы: шаблон разворачивается на боевой контур и обновляется при merge в `main`.

---

### Задача 24: Скрипт провижининга

Единственная привилегированная операция во всём процессе. Ставится на VPS один раз как `/usr/local/bin/app-provision`; специалисту разрешён через `sudoers` только он и два его помощника.

Скрипт работает только со своим слагом: чужие vhost, базы и процессы pm2 он не видит. `finflow` и `itinfra` на том же сервере не задеваются.

**Files:**
- Create: `scripts/server/provision.sh`, `scripts/server/app-deploy-key.sh`, `scripts/server/app-secret.sh`, `docs/superpowers/runbooks/server-setup.md`

- [ ] **Шаг 1: `scripts/server/provision.sh`**

```bash
#!/usr/bin/env bash
# Заводит место под новое приложение на общем VPS.
# Ставится как /usr/local/bin/app-provision, запускается через sudo.
#
# Ничего не создаёт, пока все проверки не прошли: половина контура хуже,
# чем его отсутствие — её потом никто не найдёт и не уберёт.
set -euo pipefail

SLUG="${1:-}"
PORT_FROM=3020
PORT_TO=3099
MIN_FREE_MB=4096      # место под сборку Next.js и node_modules
MIN_FREE_RAM_MB=512   # чтобы не выдавить соседей в swap
BASE_DOMAIN="161.104.50.20.sslip.io"

die() { echo "ОШИБКА: $*" >&2; exit 1; }

[[ -n "$SLUG" ]] || die "нужен слаг приложения: app-provision <слаг>"
[[ "$SLUG" =~ ^[a-z][a-z0-9-]{1,30}$ ]] || die "слаг: латиница в нижнем регистре, цифры и дефис, 2–31 символ"
[[ $EUID -eq 0 ]] || die "запускать через sudo"

# --- Проверки: слаг свободен ---
[[ -d "/var/www/$SLUG" ]] && die "каталог /var/www/$SLUG уже есть"
[[ -f "/etc/nginx/sites-available/$SLUG" ]] && die "vhost $SLUG уже есть"
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='${SLUG}_prod'" | grep -q 1 \
  && die "база ${SLUG}_prod уже есть"
sudo -u deploy PM2_HOME=/home/deploy/.pm2 pm2 describe "$SLUG" >/dev/null 2>&1 \
  && die "процесс pm2 $SLUG уже есть"

# --- Проверки: ресурсы ---
FREE_MB=$(df -Pm / | awk 'NR==2 {print $4}')
[[ "$FREE_MB" -ge "$MIN_FREE_MB" ]] || die "на / свободно ${FREE_MB} МБ, нужно ${MIN_FREE_MB}"
FREE_RAM_MB=$(free -m | awk '/^Mem:/ {print $7}')
[[ "$FREE_RAM_MB" -ge "$MIN_FREE_RAM_MB" ]] || die "свободной памяти ${FREE_RAM_MB} МБ, нужно ${MIN_FREE_RAM_MB}"

# --- Свободный порт ---
PORT=""
for p in $(seq "$PORT_FROM" "$PORT_TO"); do
  if ! ss -ltn "sport = :$p" | grep -q LISTEN; then PORT="$p"; break; fi
done
[[ -n "$PORT" ]] || die "свободных портов в диапазоне ${PORT_FROM}–${PORT_TO} нет"

# --- Откат при сбое посередине ---
#
# Взводится ЗДЕСЬ, а не раньше: всё, что выше, — проверки, и ни одна из них
# ничего не создала. Если поставить откат до них, отказ «каталог уже есть»
# сам вызовет снятие — и попытка провизионировать занятый слаг снесёт
# работающее приложение вместе с базой. Проверка занятости обязана
# отказывать, а не удалять.
#
# Ниже начинается создание, и вот его половина хуже отсутствия: упавший
# certbot (лимит сертификатов, недоступный домен) без отката оставил бы
# базу, каталог с секретами и ключи, а повторный запуск отказал бы, потому
# что каталог уже есть.
PROVISIONED=0
cleanup() {
  [[ "$PROVISIONED" -eq 1 ]] && return 0
  echo "Откатываю незавершённый провижининг ${SLUG}…" >&2
  /usr/local/bin/app-deprovision "$SLUG" --force >&2 || true
}
trap cleanup EXIT

DOMAIN="${SLUG}.${BASE_DOMAIN}"
DB_PASS=$(openssl rand -hex 24)
AUTH_SECRET=$(openssl rand -hex 32)
BOOTSTRAP_PASS=$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)

echo "Готовлю $SLUG: порт $PORT, домен $DOMAIN"

# --- PostgreSQL ---
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
CREATE ROLE ${SLUG}_app LOGIN PASSWORD '${DB_PASS}';
CREATE DATABASE ${SLUG}_prod OWNER ${SLUG}_app;
SQL

# --- Каталог и окружение ---
install -d -o deploy -g deploy -m 755 "/var/www/$SLUG"
install -o deploy -g deploy -m 600 /dev/null "/var/www/$SLUG/.env"
cat > "/var/www/$SLUG/.env" <<ENV
DATABASE_URL="postgresql://${SLUG}_app:${DB_PASS}@localhost:5432/${SLUG}_prod"
APP_ENV="production"
APP_AUTH_SECRET="${AUTH_SECRET}"
COOKIE_SECURE="true"
APP_BOOTSTRAP_LOGIN="owner"
APP_BOOTSTRAP_PASSWORD="${BOOTSTRAP_PASS}"
APP_BOOTSTRAP_NAME="Владелец"
ENV
chown deploy:deploy "/var/www/$SLUG/.env"
chmod 600 "/var/www/$SLUG/.env"

# Порт нужен деплою: он поднимает процесс, если тот ещё не существует.
echo "PORT=${PORT}" > "/var/www/$SLUG/.deploy-env"
chown deploy:deploy "/var/www/$SLUG/.deploy-env"
chmod 644 "/var/www/$SLUG/.deploy-env"

# --- Ключ 1: сервер → GitHub (тянуть приватный репозиторий) ---
sudo -u deploy ssh-keygen -q -t ed25519 -N "" \
  -f "/home/deploy/.ssh/${SLUG}_repo" -C "${SLUG}-repo@server"
cat >> /home/deploy/.ssh/config <<CFG

Host github.com-${SLUG}
    HostName github.com
    User git
    IdentityFile ~/.ssh/${SLUG}_repo
CFG
chown deploy:deploy /home/deploy/.ssh/config
chmod 600 /home/deploy/.ssh/config

# --- Ключ 2: Actions → сервер ---
# Приватную часть не печатаем: её забирает app-deploy-key по конвейеру.
# Комментарий ключа — якорь, по которому его найдёт app-deprovision.
sudo -u deploy ssh-keygen -q -t ed25519 -N "" \
  -f "/home/deploy/.ssh/${SLUG}_actions" -C "${SLUG}-actions@server"
cat "/home/deploy/.ssh/${SLUG}_actions.pub" >> /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys

# --- nginx ---
# Heredoc без кавычек — иначе не подставятся $SLUG и $PORT. Значит любая
# переменная nginx внутри обязана быть экранирована обратным слэшем, включая
# упомянутые в комментариях: под set -u неэкранированная переменная роняет
# скрипт с «unbound variable», и bash -n этого не поймает — ошибка возникает
# при выполнении, а не при разборе.
cat > "/etc/nginx/sites-available/$SLUG" <<CONF
server {
    listen 80;
    server_name ${DOMAIN};
    location / {
        proxy_pass http://127.0.0.1:${PORT};
        proxy_set_header Host \$host;
        # Адрес сокета, а не цепочка: \$proxy_add_x_forwarded_for дописывает
        # реальный адрес к тому, что прислал клиент, и первый сегмент там
        # подконтролен клиенту. Ограничение попыток по адресу читает
        # X-Real-IP именно поэтому.
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
CONF
ln -sf "/etc/nginx/sites-available/$SLUG" "/etc/nginx/sites-enabled/$SLUG"
nginx -t   # обязательно до reload: битый конфиг положит все сайты сервера
systemctl reload nginx
certbot --nginx -n --agree-tos --redirect -d "$DOMAIN" --register-unsafely-without-email
nginx -t && systemctl reload nginx

# --- Ежедневная копия базы ---
install -d -o deploy -g deploy "/home/deploy/backups/$SLUG"
# Пароль роли — в .pgpass пользователя deploy, а не в строке cron:
# /etc/cron.d читается всеми, и пароль базы оказался бы у любого на сервере.
touch /home/deploy/.pgpass
chmod 600 /home/deploy/.pgpass
chown deploy:deploy /home/deploy/.pgpass
echo "localhost:5432:${SLUG}_prod:${SLUG}_app:${DB_PASS}" >> /home/deploy/.pgpass

cat > "/etc/cron.d/${SLUG}-backup" <<CRON
# Ночная копия ${SLUG}_prod. Хранение: 14 дней плюс по одной на 1-е число.
#
# Роль указана явно. Без -U pg_dump пошёл бы в базу под ролью deploy —
# такой в PostgreSQL нет, и копия не снималась бы каждую ночь молча.
# Ошибки идут в лог, а не в /dev/null: незаметно сломанный бэкап хуже
# отсутствующего, потому что на него рассчитывают.
17 3 * * * deploy pg_dump -U ${SLUG}_app -h localhost ${SLUG}_prod 2>>/home/deploy/backups/${SLUG}/backup.log | gzip > /home/deploy/backups/${SLUG}/${SLUG}-\$(date +\%F-\%H\%M).sql.gz
37 3 * * * deploy find /home/deploy/backups/${SLUG} -name '*.sql.gz' -mtime +14 ! -name '*-01-*' -delete
CRON
chmod 644 "/etc/cron.d/${SLUG}-backup"

# --- Ops-скрипты ---
cat > "/usr/local/bin/${SLUG}-status" <<OPS
#!/usr/bin/env bash
set -u
export PM2_HOME=/home/deploy/.pm2
pm2 describe ${SLUG} | grep -E 'status|uptime|restarts' || echo "процесс ${SLUG} не запущен"
echo "HTTP: \$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:${PORT}/)"
echo "последняя копия: \$(ls -t /home/deploy/backups/${SLUG}/*.sql.gz 2>/dev/null | head -1 || echo 'нет')"
OPS
cat > "/usr/local/bin/${SLUG}-logs" <<OPS
#!/usr/bin/env bash
set -u
LINES=\${1:-100}
[ "\$LINES" -gt 1000 ] && LINES=1000
export PM2_HOME=/home/deploy/.pm2
pm2 logs ${SLUG} --lines "\$LINES" --nostream
OPS
chmod 755 "/usr/local/bin/${SLUG}-status" "/usr/local/bin/${SLUG}-logs"

# --- Права ops ---
cat > "/etc/sudoers.d/${SLUG}-ops" <<SUDO
ops ALL=(root) NOPASSWD: /usr/local/bin/${SLUG}-status, /usr/local/bin/${SLUG}-logs, /usr/local/bin/app-deploy-key ${SLUG}, /usr/local/bin/app-secret ${SLUG} *
SUDO
chmod 440 "/etc/sudoers.d/${SLUG}-ops"
visudo -c -f "/etc/sudoers.d/${SLUG}-ops"

PROVISIONED=1

# --- Итог ---
cat <<OUT

Готово. Контур $SLUG подготовлен.

  Адрес:        https://${DOMAIN}
  Порт:         ${PORT}
  База:         ${SLUG}_prod

Публичный ключ для Deploy keys репозитория (доступ только на чтение):

$(cat "/home/deploy/.ssh/${SLUG}_repo.pub")

Дальше:
  1. добавь ключ выше в репозиторий: Settings → Deploy keys (read-only);
  2. приватный ключ для Actions забери конвейером, не показывая на экране:
     ssh ops@<сервер> sudo app-deploy-key ${SLUG} | gh secret set DEPLOY_SSH_KEY
  3. пароль первого входа: sudo app-secret ${SLUG} APP_BOOTSTRAP_PASSWORD
     Передай его владельцу лично. После первого входа владелец меняет
     пароль, а APP_BOOTSTRAP_* убирается из /var/www/${SLUG}/.env.
OUT
```

- [ ] **Шаг 2: `scripts/server/deprovision.sh`**

Нужен трижды: для отката при сбое посередине, для снятия пробного
приложения после проверки шаблона и для вывода приложения из работы, когда
оно больше не нужно. Без него уборка — список из семи ручных команд, в
котором однажды забудут строку в `sudoers`.

Ставится как `/usr/local/bin/app-deprovision`.

```bash
#!/usr/bin/env bash
# Снимает всё, что завёл app-provision для одного слага.
#
# База сносится вместе с данными. Поэтому по умолчанию скрипт требует
# подтверждения словом, а не флагом: --force нужен только откату при сбое,
# где подтверждать некому и терять нечего.
set -uo pipefail

SLUG="${1:-}"
FORCE="${2:-}"

die() { echo "ОШИБКА: $*" >&2; exit 1; }

[[ "$SLUG" =~ ^[a-z][a-z0-9-]{1,30}$ ]] || die "слаг: латиница, цифры, дефис"
[[ $EUID -eq 0 ]] || die "запускать через sudo"

if [[ "$FORCE" != "--force" ]]; then
  LAST=$(ls -t "/home/deploy/backups/${SLUG}"/*.sql.gz 2>/dev/null | head -1 || true)
  cat <<WARN
Будет снято приложение ${SLUG}: база ${SLUG}_prod со всеми данными, роль,
каталог, vhost, процесс pm2, cron резервного копирования и права ops.

Последняя резервная копия: ${LAST:-нет ни одной}

Копии в /home/deploy/backups/${SLUG}/ не удаляются — забрать их можно и после.
WARN
  read -r -p "Введи слаг ещё раз, чтобы подтвердить: " CONFIRM
  [[ "$CONFIRM" == "$SLUG" ]] || die "не подтверждено"
fi

# Без set -e: снимаем всё, что найдётся, и не останавливаемся на том,
# чего уже нет. Именно это нужно и откату, и повторному запуску.
export PM2_HOME=/home/deploy/.pm2
sudo -u deploy pm2 delete "$SLUG" 2>/dev/null
sudo -u deploy pm2 save 2>/dev/null

rm -f "/etc/cron.d/${SLUG}-backup"
rm -f "/usr/local/bin/${SLUG}-status" "/usr/local/bin/${SLUG}-logs"
rm -f "/etc/sudoers.d/${SLUG}-ops"

rm -f "/etc/nginx/sites-enabled/${SLUG}" "/etc/nginx/sites-available/${SLUG}"
nginx -t && systemctl reload nginx

sudo -u postgres psql -v ON_ERROR_STOP=0 <<SQL
DROP DATABASE IF EXISTS ${SLUG}_prod;
DROP ROLE IF EXISTS ${SLUG}_app;
SQL

rm -rf "/var/www/${SLUG}"
rm -f "/home/deploy/.ssh/${SLUG}_repo" "/home/deploy/.ssh/${SLUG}_repo.pub"
rm -f "/home/deploy/.ssh/${SLUG}_actions" "/home/deploy/.ssh/${SLUG}_actions.pub"

# Из общих файлов вычищаем только свои строки. Шаблоны якорные и разные
# для каждого файла — поиск подстроки здесь недопустим: слаг одного
# приложения бывает префиксом другого, и «app» вычистил бы строки «app-two».
# Цена ошибки — отозванный ключ деплоя и переставшие сниматься копии у
# соседа, обнаруженные в тот единственный день, когда они понадобятся.

# Ключ Actions: комментарий стоит в конце строки.
if [[ -f /home/deploy/.ssh/authorized_keys ]]; then
  sed -i "/ ${SLUG}-actions@server$/d" /home/deploy/.ssh/authorized_keys
fi

# Блок Host целиком, от заголовка до своей строки IdentityFile.
if [[ -f /home/deploy/.ssh/config ]]; then
  sed -i "/^Host github\.com-${SLUG}\$/,/^[[:space:]]*IdentityFile .*${SLUG}_repo\$/d" \
    /home/deploy/.ssh/config
fi

# Строка .pgpass: поля разделены двоеточиями, якоримся на начало и на роль.
if [[ -f /home/deploy/.pgpass ]]; then
  sed -i "/^localhost:5432:${SLUG}_prod:${SLUG}_app:/d" /home/deploy/.pgpass
fi

echo "Снято: ${SLUG}. Резервные копии остались в /home/deploy/backups/${SLUG}/"
```

- [ ] **Шаг 3: `scripts/server/app-deploy-key.sh`**

```bash
#!/usr/bin/env bash
# Печатает приватный ключ Actions для одного приложения — и больше ничего.
# Вывод предназначен для конвейера в `gh secret set`, не для экрана.
set -euo pipefail
SLUG="${1:-}"
[[ "$SLUG" =~ ^[a-z][a-z0-9-]{1,30}$ ]] || { echo "неверный слаг" >&2; exit 1; }
KEY="/home/deploy/.ssh/${SLUG}_actions"
[[ -f "$KEY" ]] || { echo "ключ для ${SLUG} не найден" >&2; exit 1; }
cat "$KEY"
```

- [ ] **Шаг 4: `scripts/server/app-secret.sh`**

```bash
#!/usr/bin/env bash
# Печатает одно значение из .env одного приложения. Нужен ровно для
# передачи пароля первого входа владельцу.
set -euo pipefail
SLUG="${1:-}"
NAME="${2:-}"
[[ "$SLUG" =~ ^[a-z][a-z0-9-]{1,30}$ ]] || { echo "неверный слаг" >&2; exit 1; }
[[ "$NAME" =~ ^[A-Z_][A-Z0-9_]*$ ]] || { echo "неверное имя переменной" >&2; exit 1; }
ENV_FILE="/var/www/${SLUG}/.env"
[[ -f "$ENV_FILE" ]] || { echo "нет ${ENV_FILE}" >&2; exit 1; }
grep -E "^${NAME}=" "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d '"'
```

- [ ] **Шаг 5: `docs/superpowers/runbooks/server-setup.md`**

```markdown
# Runbook: подготовка общего VPS к шаблону

Делается один раз на сервер, не на приложение. Дальше каждое приложение
заводит себе место само командой `app-provision`.

## Предпосылки (разведка до изменений)

```bash
nginx -T | grep -E 'server_name|listen|proxy_pass'
sudo -u deploy PM2_HOME=/home/deploy/.pm2 pm2 ls
sudo -u deploy node -v            # >= 26
sudo -u postgres psql -tAc "select version()"   # PostgreSQL 18
which certbot openssl ss
df -h /; free -h
```

## Установка скриптов

```bash
install -m 755 scripts/server/provision.sh      /usr/local/bin/app-provision
install -m 755 scripts/server/deprovision.sh    /usr/local/bin/app-deprovision
install -m 755 scripts/server/app-deploy-key.sh /usr/local/bin/app-deploy-key
install -m 755 scripts/server/app-secret.sh     /usr/local/bin/app-secret
```

## Пользователи

- `deploy` — владеет `/var/www/*`, запускает процессы pm2. Логин по ключу.
- `ops` — учётка специалистов. Своих прав не имеет: всё, что ей можно,
  перечислено в `/etc/sudoers.d/*-ops`, и добавляет туда строки сам
  `app-provision`.

Право запускать `app-provision` выдаётся один раз, вручную:

```
ops ALL=(root) NOPASSWD: /usr/local/bin/app-provision
```

Ключ специалиста добавляется в `/home/ops/.ssh/authorized_keys` владельцем —
это второе и последнее ручное действие в процессе.

## Проверка

```bash
sudo -u ops sudo -n app-provision 2>&1 | head -1   # «нужен слаг приложения»
```
```

- [ ] **Шаг 6: Вернуть строку ledger'а в `included`**

В `CHECKLIST.md` строка про ежедневную резервную копию стоит `available` —
на момент задачи 21 кода копирования в шаблоне не было ни строки. Теперь он
есть, и строку надо привести в соответствие:

```markdown
| Ежедневная резервная копия базы | `included` | cron заводит провижинер при установке: 14 дней плюс по одной на 1-е число месяца |
```

Это не бухгалтерия ради бухгалтерии: ledger — источник правды о том, что
приложение умеет, и правило «строки нет — значит нет» работает, только пока
строки не врут. Один раз соврав в сторону «уже есть», он приучает себе не
верить.

- [ ] **Шаг 7: Проверка синтаксиса**

Run: `bash -n scripts/server/provision.sh && bash -n scripts/server/deprovision.sh && bash -n scripts/server/app-deploy-key.sh && bash -n scripts/server/app-secret.sh`
Expected: без вывода — синтаксис верный

- [ ] **Шаг 8: Коммит**

```bash
git add scripts/server CHECKLIST.md docs/superpowers/runbooks/server-setup.md
git commit -m "feat: провижининг приложения на общем VPS"
```

---

### Задача 25: GitHub Actions

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `.github/workflows/backup.yml`

- [ ] **Шаг 1: `.github/workflows/ci.yml`**

```yaml
name: ci

on:
  push:
    branches-ignore: [main]
  pull_request:
    branches: [main]

jobs:
  checks:
    runs-on: ubuntu-latest
    # Переменные заданы на весь job, а не на шаг сборки: любой модуль,
    # который импортирует lib/env.ts, требует их уже при импорте — а такой
    # модуль однажды окажется в цепочке импортов теста.
    env:
      DATABASE_URL: postgresql://placeholder:placeholder@localhost:5432/placeholder
      APP_ENV: local
      APP_AUTH_SECRET: ci-build-secret-not-used-anywhere-real
      COOKIE_SECURE: "false"
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm run format:check
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run test
      - run: npm run build
```

- [ ] **Шаг 2: `.github/workflows/deploy.yml`**

```yaml
name: deploy

on:
  push:
    branches: [main]

jobs:
  quality:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:18
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: apptemplate_test
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U postgres"
          --health-interval 5s
          --health-timeout 5s
          --health-retries 10
    env:
      DATABASE_URL: postgresql://postgres:postgres@localhost:5432/apptemplate_test
      APP_ENV: local
      APP_AUTH_SECRET: e2e-secret-not-used-anywhere-real-000000
      COOKIE_SECURE: "false"
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm run format:check
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run test
      - run: npx prisma migrate deploy
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e

  deploy:
    needs: quality
    runs-on: ubuntu-latest
    concurrency: deploy
    steps:
      - name: Доставка на контур
        run: |
          mkdir -p ~/.ssh
          echo "${{ secrets.DEPLOY_SSH_KEY }}" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          ssh-keyscan -H ${{ secrets.SERVER_HOST }} >> ~/.ssh/known_hosts 2>/dev/null
          ssh deploy@${{ secrets.SERVER_HOST }} 'bash -s' <<'EOF'
          set -euo pipefail
          SLUG=apptemplate
          DIR=/var/www/$SLUG
          cd "$DIR"
          source "$DIR/.deploy-env"   # даёт PORT

          # Первый деплой: кода ещё нет, клонируем через alias с ключом репо.
          if [ ! -d "$DIR/.git" ]; then
            git clone "git@github.com-$SLUG:${{ github.repository }}.git" .
          fi

          git fetch origin main
          git reset --hard origin/main
          npm ci
          npx prisma migrate deploy
          npm run build

          export PM2_HOME=/home/deploy/.pm2
          if pm2 describe "$SLUG" > /dev/null 2>&1; then
            pm2 reload "$SLUG" --update-env
          else
            pm2 start npm --name "$SLUG" --cwd "$DIR" -- start -- -p "$PORT"
            pm2 save
          fi

          sleep 3
          CODE=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/")
          # 307 — переброс на форму входа, это норма для живого контура.
          case "$CODE" in 200|307) ;; *) echo "контур ответил $CODE"; exit 1 ;; esac
          echo "доставлено: $(git rev-parse --short HEAD)"
          EOF
```

`SLUG=apptemplate` в скрипте — плейсхолдер, заменяемый при установке.

- [ ] **Шаг 3: `.github/workflows/backup.yml`**

```yaml
name: backup-check

on:
  schedule:
    # 07:00 МСК — копия снимается в 03:17, к утру она обязана быть.
    - cron: "0 4 * * *"
  workflow_dispatch:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - name: Проверить свежесть ночной копии
        run: |
          mkdir -p ~/.ssh
          echo "${{ secrets.DEPLOY_SSH_KEY }}" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          ssh-keyscan -H ${{ secrets.SERVER_HOST }} >> ~/.ssh/known_hosts 2>/dev/null
          ssh deploy@${{ secrets.SERVER_HOST }} 'bash -s' <<'EOF'
          set -euo pipefail
          SLUG=apptemplate
          LATEST=$(ls -t /home/deploy/backups/$SLUG/*.sql.gz 2>/dev/null | head -1 || true)
          [ -n "$LATEST" ] || { echo "копий нет вообще"; exit 1; }
          AGE_H=$(( ( $(date +%s) - $(stat -c %Y "$LATEST") ) / 3600 ))
          SIZE=$(stat -c %s "$LATEST")
          echo "последняя копия: $LATEST, ${AGE_H} ч назад, ${SIZE} байт"
          # Копия старше суток или подозрительно маленькая — это авария:
          # о ней надо узнать до того, как она понадобится.
          [ "$AGE_H" -le 26 ] || { echo "копия устарела"; exit 1; }
          [ "$SIZE" -ge 1024 ] || { echo "копия подозрительно мала"; exit 1; }
          EOF
```

- [ ] **Шаг 4: Коммит**

```bash
git add .github/workflows
git commit -m "ci: проверки, доставка на контур и контроль резервных копий"
```

---

### Задача 26: Команды доставки и наблюдения

**Files:**
- Create: `docs/commands/ship.md`, `docs/commands/status.md`, `docs/commands/logs.md`, `docs/commands/rollback.md`

- [ ] **Шаг 1: `docs/commands/ship.md`**

```markdown
# /ship — доставить изменения на контур

Строго по шагам.

1. Проверь текущую ветку (`git branch --show-current`). Если это `main` с
   незакоммиченными изменениями фичи — сначала создай feature-ветку:
   `git switch -c feature/<короткий-слаг>`.
2. Если есть незакоммиченные изменения: прогони
   `npm run format && npm run lint && npm run typecheck && npm run test`,
   исправь падения, затем закоммить (conventional commit, описание на
   русском).
3. `git push -u origin feature/<ветка>` и дождись CI:
   `gh run watch $(gh run list --branch feature/<ветка> -L1 --json databaseId -q '.[0].databaseId') --exit-status`
4. `git fetch origin && git switch main && git pull origin main`
5. `git merge --no-ff feature/<ветка>` — конфликты решай по смыслу; если
   конфликт затрагивает чужую незнакомую логику, остановись и спроси.
6. `git push origin main`
7. Дождись доставки:
   `gh run watch $(gh run list --branch main -L1 --json databaseId -q '.[0].databaseId') --exit-status`
   Красный прогон — прочитай `gh run view --log-failed`, почини причину на
   feature-ветке и повтори с шага 2.
8. Удали слитую ветку (`git branch -d feature/<ветка>`) и назови
   пользователю адрес контура.

**Помни:** контур один, и он боевой. Проверки шага 2 и CI-гейт — всё, что
стоит между правкой и живыми людьми. Если после доставки что-то сломалось,
лечит `/rollback`.

**Запрещено:** пушить в `main` в обход merge с feature-ветки; отключать
проверки, чтобы «просто доехало».
```

- [ ] **Шаг 2: `docs/commands/status.md`**

```markdown
# /status — состояние контура

1. Серверное состояние:
   `ssh ops@<сервер> sudo <слаг>-status`
   Если SSH-доступ отклонён — скажи пользователю, что нужен ops-ключ, и
   продолжай со следующего шага.
2. Последние прогоны:
   `gh run list -L5 --json name,headBranch,status,conclusion,updatedAt`
3. Контроль резервных копий:
   `gh run list --workflow=backup.yml -L3 --json status,conclusion,updatedAt`
4. Сведи в короткий ответ: жив ли процесс, код HTTP, статус последней
   доставки, когда снималась последняя копия.

Живость подтверждают 200 или 307. 307 — переброс на форму входа, это норма:
контур закрыт собственной авторизацией.

Данные контура боевые, поэтому свежесть копии в этом списке важнее всего
остального. Копия старше суток — скажи об этом отдельно и первым делом.
```

- [ ] **Шаг 3: `docs/commands/logs.md`**

```markdown
# /logs — логи контура

Аргумент необязательный: число строк (до 1000, по умолчанию 100).

`ssh ops@<сервер> sudo <слаг>-logs [строк]`

Если SSH-доступ отклонён — скажи пользователю, что нужен ops-ключ.

Разбери вывод, а не вываливай его целиком: если видны ошибки, объясни
человеческим языком, что происходит, и предложи следующий шаг. Пользователь
этой команды — не разработчик, стек вызовов ему ничего не говорит.
```

- [ ] **Шаг 4: `docs/commands/rollback.md`**

```markdown
# /rollback — вернуть предыдущую доставку

**Сначала пойми, что именно сломалось.** Это две разные аварии:

| Что сломалось | Чем чинить |
|---|---|
| Экран, расчёт, отчёт | откат кода — эта команда |
| Данные (миграция удалила колонку, синк затёр) | восстановление копии, эта команда НЕ поможет |

Откат кода не отменяет миграцию: если колонку удалили, её нет и после
отката, а старый код на такой базе не поднимется. Если авария про данные —
остановись и скажи: нужен дамп с сервера, каталог
`/home/deploy/backups/<слаг>/`, и **перед восстановлением обязательно снять
дамп испорченного состояния**, иначе разбирать причину будет не на чем.

## Порядок

1. `git fetch origin` и покажи последние доставки:
   `git log origin/main --merges --oneline -10`
   Точка отката по умолчанию — последний merge-коммит. Если аргументом дан
   коммит, считай точкой его.
2. Покажи, что уйдёт, и спроси подтверждение. Отдельно проверь миграции:
   `git diff <точка-отката>..origin/main --stat -- prisma/migrations/`
   Миграции в списке — предупреди, что откат кода их не отменит.
3. Откат — **возвратом изменений, а не переписыванием истории**:
   ```
   git switch main
   git pull origin main
   git revert --no-commit -m 1 <merge-коммит>
   git commit -m "revert: откат доставки <коммит>"
   git push origin main
   ```
   Форс-пуш в `main` запрещён: на репозитории параллельно работают
   несколько копий, и переписанная история ломает их все. Возврат даёт то же
   состояние контура и никого не ломает.
4. Дождись доставки:
   `gh run watch $(gh run list --branch main -L1 --json databaseId -q '.[0].databaseId') --exit-status`
5. Проверь живость и скажи пользователю, на каком коммите теперь контур.
6. Причину поломки чини на feature-ветке и доставляй обычным `/ship`.
```

- [ ] **Шаг 5: Обёртки для Claude Code и Cursor**

```bash
mkdir -p .claude/commands .cursor/commands
for c in onboarding ship status logs rollback; do
  case $c in
    onboarding) d="Установка приложения из шаблона с нуля" ;;
    ship)       d="Доставить изменения на боевой контур" ;;
    status)     d="Состояние контура: процесс, HTTP, доставки, копии" ;;
    logs)       d="Логи контура" ;;
    rollback)   d="Вернуть предыдущую доставку" ;;
  esac
  printf -- '---\ndescription: %s\n---\n\nПрочитай `docs/commands/%s.md` и выполни его шаги.\n' "$d" "$c" > ".claude/commands/$c.md"
  printf -- '---\ndescription: %s\n---\n\nПрочитай `docs/commands/%s.md` и выполни его шаги.\n' "$d" "$c" > ".cursor/commands/$c.md"
done
```

Обёртки, а не симлинки: симлинки в git на Windows требуют отдельной
настройки, а специалисты на Windows есть.

- [ ] **Шаг 6: Проверка**

Run: `ls .claude/commands .cursor/commands && head -5 .claude/commands/ship.md`
Expected: по пять файлов в каждом каталоге; в заголовке — описание и ссылка на канон.

- [ ] **Шаг 7: Коммит**

```bash
git add docs/commands .claude/commands .cursor/commands
git commit -m "docs: команды доставки и наблюдения с обёртками под агентов"
```

---

### Задача 27: Проверка готовности машины

**Files:**
- Create: `scripts/onboarding-check.mjs`

- [ ] **Шаг 1: `scripts/onboarding-check.mjs`**

```js
import { execSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"

// Итоговая таблица установки: что готово, что нет. WARN — это «можно
// продолжать», FAIL — «дальше не поедет».

const rows = []
const add = (name, state, note = "") => rows.push({ name, state, note })

function version(cmd) {
  try {
    return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()
  } catch {
    return null
  }
}

const node = version("node --version")
add("Node.js 26+", node && Number(node.slice(1).split(".")[0]) >= 26 ? "OK" : "FAIL", node ?? "не найден")

const git = version("git --version")
add("git", git ? "OK" : "FAIL", git ?? "не найден")

const psql = version("psql --version")
add("PostgreSQL 18", psql?.includes(" 18") ? "OK" : "WARN", psql ?? "не найден")

const gh = version("gh --version")
add("GitHub CLI", gh ? "OK" : "FAIL", gh?.split("\n")[0] ?? "не найден")

add("gh авторизован", version("gh auth status") ? "OK" : "WARN", "нужен для секретов и ключа деплоя")

const name = version("git config --global user.name")
const email = version("git config --global user.email")
add("git-идентичность", name && email ? "OK" : "FAIL", name && email ? `${name} <${email}>` : "не настроена")

add(".env", existsSync(".env") ? "OK" : "FAIL", existsSync(".env") ? "" : "скопируй из .env.example")

if (existsSync(".env")) {
  const env = readFileSync(".env", "utf8")
  const secret = /^APP_AUTH_SECRET="?(.*?)"?$/m.exec(env)?.[1] ?? ""
  add("APP_AUTH_SECRET", secret.length >= 32 ? "OK" : "FAIL", secret.length >= 32 ? "" : "нужна строка не короче 32 символов")
}

const remote = version("git remote get-url origin")
const isTemplate = remote?.includes("app-template") ?? false
add(
  "origin отвязан от шаблона",
  remote === null ? "WARN" : isTemplate ? "FAIL" : "OK",
  remote ?? "origin не задан"
)

// Три состояния, а не два. Проверка держится на том, что git grep выходит
// с ненулевым кодом, когда совпадений нет, — но с тем же ненулевым кодом он
// выходит, если git недоступен или команда упала. Без различения «не
// проверено» выглядело бы как «проверено и чисто» — а это самая
// ответственная строка таблицы: она подтверждает, что шаблон переименован.
// Соврав здесь, проверка оставит приложение с чужим именем базы и процесса.
// Исключено то, что об этих именах *говорит*, а не использует их: сам этот
// скрипт (содержит строку поиска), CHECKLIST.md (называет плейсхолдеры в
// пункте «После установки»), docs/commands/onboarding.md (приводит их как
// примеры в таблице переименования) и вся docs/superpowers — план и спека
// сборки шаблона. Без исключений проверка находила бы их вечно, строка
// «переименование» никогда не становилась бы OK — и шаг K команды
// установки, требующий «всё должно быть OK», оказался бы невыполнимым.
//
// package-lock.json исключён по другой причине: руками его не правят, имя
// туда подтягивает сам npm install. Но проверка запускается и до install,
// и тогда файл давал бы замечание, которого нет ни в одной таблице.
const renamed = git
  ? version(
      "git grep -l apptemplate -- . ':!docs/superpowers'" +
        " ':!scripts/onboarding-check.mjs' ':!CHECKLIST.md'" +
        " ':!docs/commands/onboarding.md' ':!package-lock.json'"
    )
  : null
// Заголовок README ищется отдельно и точным шаблоном. Общий поиск его не
// видит: там дефисная форма, а не идентификатор. Добавить «app-template» в
// общий шаблон нельзя — тогда вечно находились бы ссылки вида
// «git clone …/webkoth/app-template», которые трогать как раз нельзя, и
// проверка снова стала бы невыполнимой. Заголовок отличается от ссылок
// началом строки, и этого достаточно.
const heading = git ? version('git grep -l "^# app-template" -- README.md') : null
const leftovers = renamed || heading

add(
  "переименование",
  !git ? "WARN" : leftovers ? "WARN" : "OK",
  !git
    ? "не проверено: git недоступен"
    : renamed
      ? "остались шаблонные идентификаторы"
      : heading
        ? "заголовок README остался шаблонным"
        : ""
)

const bootstrap = existsSync("AGENTS.md") && readFileSync("AGENTS.md", "utf8").includes("BOOTSTRAP_ONLY_START")
add("Bootstrap-блоки удалены", bootstrap ? "WARN" : "OK", bootstrap ? "удали в конце установки" : "")

const width = Math.max(...rows.map((r) => r.name.length))
console.log("")
for (const r of rows) {
  console.log(`${r.state.padEnd(5)} ${r.name.padEnd(width)}  ${r.note}`)
}
console.log("")
// Итог не должен противоречить таблице. «Всё готово» при трёх WARN выше —
// это разрешение остановиться там, где останавливаться рано: после
// настоящей установки замечаний быть не должно, все три гаснут. FAIL
// блокирует, WARN — нет, но молчать о нём в сводке нельзя.
const failed = rows.filter((r) => r.state === "FAIL").length
const warned = rows.filter((r) => r.state === "WARN").length
console.log(
  failed
    ? `Не готово: ${failed}`
    : warned
      ? `Готово, но есть замечания: ${warned} — посмотри строки WARN`
      : "Всё готово"
)
process.exitCode = failed ? 1 : 0
```

- [ ] **Шаг 2: Прогнать**

Run: `node scripts/onboarding-check.mjs`
Expected: таблица; в шаблоне ожидаемо `FAIL` на «origin отвязан» и `WARN` на переименовании — это признак того, что проверка работает.

- [ ] **Шаг 3: Коммит**

```bash
git add scripts/onboarding-check.mjs
git commit -m "feat: проверка готовности машины при установке"
```

---

### Задача 28: `/onboarding` — установка от клона до контура

Самая длинная команда в проекте: её выполняет агент один раз на приложение, и ошибка здесь стоит дороже всего.

**Files:**
- Create: `docs/commands/onboarding.md`

- [ ] **Шаг 1: Написать файл**

```markdown
# /onboarding — установка приложения из шаблона

Проведи установку от клонированного шаблона до работающего боевого контура.
Иди по шагам, после каждого блока коротко сообщай статус. Если шаг уже
выполнен — проверь и иди дальше. При ошибке установки разберись сам, не
бросай пользователя с сырой командой.

Говори по-русски. Пользователь — доменный специалист, не разработчик:
объясняй продуктовым языком, техническую глубину добавляй только там, где
без неё не принять решение.

## A. Знакомство

Спроси: имя и фамилию (для авторства коммитов), рабочий email, название
приложения и слаг (латиница в нижнем регистре, цифры и дефис — им будут
названы база, процесс и адрес).

## B. Софт

Нужны: git, Node.js 26, PostgreSQL 18, GitHub CLI (`gh`).

- **Windows (PowerShell):**
  `winget install --silent Git.Git OpenJS.NodeJS GitHub.cli PostgreSQL.PostgreSQL.18`
  После установки PostgreSQL спроси пароль суперпользователя `postgres`,
  который пользователь задал установщику. Перезапусти терминал, проверь
  версии.
- **macOS:** `brew install git node gh postgresql@18 && brew services start postgresql@18`
- **Linux (Ubuntu/Debian):** git и gh из apt (gh — репозиторий
  cli.github.com), Node 26 — NodeSource, PostgreSQL 18 — PGDG.

Затем `gh auth login` (HTTPS, авторизация через браузер) и
`git config --global user.name` / `user.email` из шага A.

## C. Анкета

Заполни `CHECKLIST.md` вопросами из него, по-русски и продуктовым языком.
Разделы «Приложение» и «Первая версия» обязательны до любой работы над
кодом. Состояние установки переведи в `идёт`.

Ничего из раздела «Решает агент» у пользователя не спрашивай.

## D. Переименование

**Не делай глобальную замену.** Сначала инвентаризация:

`rg -n "apptemplate|app-template"`

Затем правь каждый владеющий источник по отдельности:

| Что | Где |
|---|---|
| имя пакета | `package.json` — в `package-lock.json` имя подтянет сам `npm install` на шаге F, руками его не правят |
| имя базы | `.env.example`, `.github/workflows/deploy.yml` |
| имя куки сессии | `lib/auth/token.ts` |
| имя процесса и слаг | `.github/workflows/deploy.yml`, `backup.yml` |
| заголовки | `AGENTS.md`, `CLAUDE.md`, `README.md`, `app/layout.tsx` |
| правило `gh` | `.claude/settings.json` |
| имя тестовой базы | `.github/workflows/deploy.yml`, `scripts/prepare-e2e-db.mjs`, `lib/env-schema.test.ts`, `tests/e2e/db-url.ts` |

Глобальный `sed` сломает половину молча: одно и то же слово в разных файлах
значит разное, и часть вхождений менять нельзя.

Смысл различается и **внутри одного файла**. В `README.md` заголовок — это
имя приложения и подлежит замене, а `git clone …/webkoth/app-template` и
«установка из шаблона app-template» — имя репозитория-источника, его трогать
нельзя. Читай каждое вхождение, а не файл целиком.

`.env` в таблице нет намеренно: на этом шаге его ещё не существует, он
появляется в шаге F копированием уже переименованного `.env.example`.

После правок прогони поиск ещё раз — `node scripts/onboarding-check.mjs`
покажет строку «переименование». Она обязана стать `OK`; если нет, поиск
назовёт оставшиеся файлы.

## E. Репозиторий

1. `git remote -v` — покажи, что origin сейчас указывает на шаблон.
2. Спроси адрес нового репозитория. Владелец создаёт его руками в профиле
   `webkoth` и даёт роль `admin` — без admin установка не сможет завести
   секреты Actions и ключ деплоя.
3. `git remote remove origin`
4. `git remote add origin <URL>`
5. `git push -u origin main`
6. Проверь права: `gh api repos/<владелец>/<репо> --jq .permissions.admin`
   должно вернуть `true`.

Если адреса ещё нет — оставь репозиторий без origin и скажи, что публикация
не настроена. Не открывай PR в шаблон.

## F. Локальная разработка

- Создай базу:
  - **Windows:** `psql -U postgres -c "CREATE ROLE <слаг> LOGIN PASSWORD '<слаг>' CREATEDB;"`
    и `psql -U postgres -c "CREATE DATABASE <слаг>_dev OWNER <слаг>;"`
  - **macOS/Linux:** `createdb <слаг>_dev`
- `cp .env.example .env`, подставь `DATABASE_URL`, сгенерируй
  `APP_AUTH_SECRET`:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
  и придумай `APP_BOOTSTRAP_PASSWORD`.
- `npm install`
- `npx prisma migrate dev`
- `npx prisma db seed`
- `npx playwright install chromium`
- `npm run dev`, открой http://localhost:3000, войди учёткой из
  `APP_BOOTSTRAP_*`, покажи пользователю главную страницу и раздел
  «Расходы». Останови dev-сервер.
- `node scripts/onboarding-check.mjs` — покажи таблицу.

## G. Ключ машины

```
ssh-keygen -t ed25519 -f ~/.ssh/<слаг>_ops -N "" -C "<слаг>-<имя>-<машина>"
```

Добавь в `~/.ssh/config`:

```
Host <слаг>-ops
    HostName 161.104.50.20
    User ops
    IdentityFile ~/.ssh/<слаг>_ops
```

Выведи публичный ключ (`~/.ssh/<слаг>_ops.pub`) с текстом: «Отправь этот
ключ владельцу — он даст доступ к серверу». Шаги H–J ждут этого; если ключ
ещё не добавлен, скажи об этом прямо и предложи вернуться позже.

## H. Контур

`ssh <слаг>-ops sudo app-provision <слаг>`

Скрипт сам выбирает порт, заводит базу, vhost, сертификат, cron резервных
копий и ops-скрипты. На выходе — адрес контура и публичный ключ репозитория.

Запиши адрес, порт и имя базы в раздел «Контур» файла `CHECKLIST.md`.

Если скрипт отказался из-за нехватки места или памяти — не обходи проверку.
Скажи владельцу: серверу нужно место, иначе новое приложение положит
соседние.

## I. Автоматическая доставка

1. Публичный ключ из шага H — в репозиторий как read-only Deploy key:
   `gh repo deploy-key add <файл> --title "<слаг>-server"`
   (ключ можно сохранить во временный файл и удалить после).
2. `gh secret set SERVER_HOST --body "161.104.50.20"`
3. Приватный ключ Actions — конвейером, **не показывая на экране**:
   `ssh <слаг>-ops sudo app-deploy-key <слаг> | gh secret set DEPLOY_SSH_KEY`

## J. Первая доставка

`git push origin main` — если после шага E ничего не менялось, сделай пустой
коммит или доставь изменения переименования.

Дождись прогона:
`gh run watch $(gh run list --branch main -L1 --json databaseId -q '.[0].databaseId') --exit-status`

Проверь контур: `curl -s -o /dev/null -w "%{http_code}" https://<слаг>.161.104.50.20.sslip.io`
Ответ 200 или 307 — контур жив.

Возьми пароль первого входа и передай его пользователю для владельца:
`ssh <слаг>-ops sudo app-secret <слаг> APP_BOOTSTRAP_PASSWORD`

Скажи прямо: этот пароль передаётся лично, после первого входа владелец его
меняет, а `APP_BOOTSTRAP_*` убирается из `/var/www/<слаг>/.env`.

## K. Завершение

1. Удали блоки между `BOOTSTRAP_ONLY_START` и `BOOTSTRAP_ONLY_END` из
   `AGENTS.md` и `CLAUDE.md`.
2. В `CHECKLIST.md` поставь состояние `завершена ГГГГ-ММ-ДД` и отметь
   чек-листы «Проверки окружения» и «После установки».
3. Прогони `node scripts/onboarding-check.mjs` — всё должно быть OK.
4. Доставь это обычным `/ship`.
5. Скажи пользователю итог: адрес контура, его учётная запись, что осталось
   у владельца, и что работа над фичами начинается со слов «хочу сделать …».
```

- [ ] **Шаг 2: Коммит**

```bash
git add docs/commands/onboarding.md
git commit -m "docs: команда установки от клона до боевого контура"
```

---

### Задача 29: Сборка целиком и публикация шаблона

**Files:**
- Modify: нет; проверка и первый пуш

- [ ] **Шаг 1: Полная проверка**

Run: `npm run format && npm run lint && npm run typecheck && npm run test && npm run build`
Expected: всё зелёное, сборка проходит

- [ ] **Шаг 2: E2E**

Run: `npm run test:e2e`
Expected: PASS

- [ ] **Шаг 3: Проверить, что главная показывает правила**

Run: `npm run dev`, войти, открыть `/`
Expected: плашка «Локальная разработка», ниже — содержимое `CHECKLIST.md`,
`AGENTS.md` и пяти команд из `docs/commands/`. Остановить dev-сервер.

- [ ] **Шаг 4: Проверить полноту плейсхолдеров**

Run: `rg -n "apptemplate|app-template" --files-with-matches`
Expected: список совпадает с таблицей из шага D команды `/onboarding`. Если
файл есть в выводе, но не в таблице, — дописать его в таблицу: иначе при
установке имя останется шаблонным.

- [ ] **Шаг 5: Опубликовать шаблон**

```bash
git remote add origin https://github.com/webkoth/app-template.git
git push -u origin main
```

- [ ] **Шаг 6: Проверить установку на живом примере**

Развернуть из шаблона пробное приложение по `docs/commands/onboarding.md`
целиком, до отвечающего контура. Это единственный способ убедиться, что
шаблон работает: все остальные проверки проверяют части.

После проверки — убрать пробное приложение: `pm2 delete`, `dropdb`,
удалить vhost, каталог, cron и файл в `/etc/sudoers.d/`.

---

**Готово.** Шаблон разворачивается одной командой, правила читают все агенты, контур поднимается сам.
