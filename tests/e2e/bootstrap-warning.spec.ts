import { expect, test } from "@playwright/test"
import { hashPassword } from "../../lib/auth/password"
import { makeUser, prisma, signIn } from "./helpers"

/**
 * Предупреждение о входе под учётной записью из переменных окружения.
 *
 * Отдельный файл, а не часть смоука лендинга: витрину удалят вместе с
 * первой настоящей фичей, а предупреждение останется — оно про доступ, а
 * не про оформление.
 *
 * Логин дефолтной учётки читается из окружения так же, как его читает
 * приложение: в CI переменной нет и действует умолчание схемы.
 */
const BOOTSTRAP_LOGIN = process.env.APP_BOOTSTRAP_LOGIN ?? "admin"
const PASSWORD = "bootstrap-e2e-password"

// Учётка заводится upsert-ом, а не makeUser: логин обязан совпасть с тем,
// что приложение считает дефолтным, поэтому случайное имя тут не годится.
// Прогон повторяют, и create упал бы на уникальном индексе.
test("под дефолтной учётной записью висит предупреждение", async ({ page }) => {
  await prisma.user.upsert({
    where: { login: BOOTSTRAP_LOGIN },
    update: { passwordHash: hashPassword(PASSWORD), status: "active" },
    create: {
      login: BOOTSTRAP_LOGIN,
      name: "Администратор",
      role: "admin",
      passwordHash: hashPassword(PASSWORD),
    },
  })

  await signIn(page, BOOTSTRAP_LOGIN, PASSWORD)
  await expect(page.getByTestId("bootstrap-warning")).toBeVisible()
  await expect(page.getByTestId("bootstrap-warning")).toContainText(
    "Пользователи"
  )
})

// Обратная проверка важнее прямой: предупреждение, висящее у всех подряд,
// перестают замечать — и тогда оно не сработает там, где нужно.
test("обычного человека предупреждение не донимает", async ({ page }) => {
  const user = await makeUser("editor")
  await signIn(page, user.login, user.password)
  await expect(page.getByTestId("bootstrap-warning")).toHaveCount(0)
})
