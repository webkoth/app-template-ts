import { expect, test } from "@playwright/test"
import { makeUser, signIn } from "./helpers"

// Раньше этот тест жил в landing.spec.ts. Но /docs — не часть витрины: это
// отдельная возможность в реестре, и она остаётся, когда landing.spec.ts
// целиком удалится вместе со стартовой страницей на первой настоящей фиче.
// Свой файл на маршрут не пропадает молча вслед за витриной.
test("подсказки для работы с ИИ открываются на /docs", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  await page.goto("/docs")
  // Проверяем заголовок самой страницы, а не текст из AGENTS.md: там первой
  // строкой стоит имя приложения, и после переименования при установке тест
  // падал бы у каждого, кто развернул шаблон.
  await expect(page.getByRole("heading", { name: "Работа с ИИ" })).toBeVisible()
  const guide = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Работа с ИИ", exact: true }),
  })
  await expect(guide).toContainText("/onboarding")
  await expect(guide).toContainText("$app-onboarding")
  await expect(guide).toContainText("brainstorming")
  await expect(guide).toContainText("новую сессию")
  await expect(guide).not.toContainText(
    /(?:\/|\$app-)(?:check|status|logs|ship|rollback)\b/
  )
  await expect(page.getByText("Как здесь работают")).toBeVisible()
})
