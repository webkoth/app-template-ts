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
    // Пароль учебного входа действует только локально.
    APP_BOOTSTRAP_LOGIN: z.string().default("admin"),
    APP_BOOTSTRAP_PASSWORD: z.string().optional(),
    APP_BOOTSTRAP_NAME: z.string().default("Администратор"),
  })
  .refine((e) => e.APP_ENV !== "production" || e.COOKIE_SECURE, {
    path: ["COOKIE_SECURE"],
    message:
      "на боевом контуре кука сессии обязана быть Secure: контур под HTTPS",
  })
  .transform((e) => ({
    ...e,
    APP_BOOTSTRAP_PASSWORD:
      e.APP_BOOTSTRAP_PASSWORD ?? (e.APP_ENV === "local" ? "admin" : ""),
  }))
  .refine(
    (e) =>
      e.APP_ENV !== "production" ||
      !e.APP_BOOTSTRAP_LOGIN ||
      !e.APP_BOOTSTRAP_PASSWORD ||
      e.APP_BOOTSTRAP_PASSWORD.trim().length >= 16,
    {
      path: ["APP_BOOTSTRAP_PASSWORD"],
      message:
        "Задайте уникальный пароль от 16 символов или пустую строку для отключения первого входа",
    }
  )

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
