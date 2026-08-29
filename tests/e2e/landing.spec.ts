import { expect, test } from "@playwright/test"
import { makeUser, signIn } from "./helpers"

test("лендинг показывает шаги", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  // data-testid, а не текст заголовка: содержимое app/page.tsx — это текст
  // конкретного приложения, и владелец волен переписать его целиком.
  await expect(page.getByTestId("steps-heading")).toBeVisible()
})

// Витрина держит сетку карточек-метрик — то, что первым вылезает за край
// на узком экране, пока десктопный прогон об этом молчит.
test("на мобильной ширине лендинг не даёт горизонтальной прокрутки", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })

  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  // Допуск в 1px — округление субпиксельных значений в разных браузерах.
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1)
})

// Ищем по data-testid, а не по тексту ссылки: подпись hero-кнопок — текст
// конкретного приложения, его владелец волен переписать. Но .and() с
// getByRole("link") сохраняет саму суть старой проверки: ссылка, случайно
// завёрнутая в Button (render + nativeButton), по клику вела бы туда же —
// тест на переход остался бы зелёным, — но Base UI поверх такого render
// всё равно ставит role="button", и для скринридера это перестаёт быть
// ссылкой: её нет в списке ссылок страницы, её нельзя открыть в новой
// вкладке. Такую регрессию заметить нечем, кроме проверки роли.
test("кнопки hero действительно ведут на свои маршруты", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  const primaryLink = page
    .getByRole("link")
    .and(page.getByTestId("hero-primary-link"))
  await primaryLink.click()
  await expect(page).toHaveURL("/expenses")

  await page.goBack()
  await expect(page).toHaveURL("/")

  // «Правила и команды» есть и в hero, и в подвале страницы — у каждой свой
  // testid, поэтому в отличие от поиска по тексту тут не нужен .first().
  const docsLink = page
    .getByRole("link")
    .and(page.getByTestId("hero-docs-link"))
  await docsLink.click()
  await expect(page).toHaveURL("/docs")
})

// Тот же приём: ссылка на витрину компонентов, случайно завёрнутая в
// Button, вела бы туда же по клику — тест на переход остался бы зелёным —
// но перестала бы быть ссылкой для скринридера.
test("ссылка на дизайн ведёт на /design", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  const designLink = page.getByRole("link").and(page.getByTestId("design-link"))
  await designLink.click()
  await expect(page).toHaveURL("/design")
})
