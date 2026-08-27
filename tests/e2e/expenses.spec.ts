import { expect, test, type Page } from "@playwright/test"
import { makeUser, prisma, signIn } from "./helpers"

// См. пояснение в auth.spec.ts: getByRole("alert") ловит и announcer
// Next.js App Router, и настоящее сообщение формы — сужаем областью формы,
// а не тегом (у ошибки в разных местах приложения разный тег).
function alert(page: Page) {
  return page.locator("form").getByRole("alert")
}

test("editor заводит расход, и он попадает в журнал аудита", async ({
  page,
}) => {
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
  await expect(alert(page)).toHaveText("Сумма не похожа на число")
})
