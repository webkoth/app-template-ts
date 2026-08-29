import { expect, test } from "@playwright/test"
import { makeUser, signIn } from "./helpers"

test("лендинг показывает витрину и шаги", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  // data-testid, а не текст заголовка: содержимое app/page.tsx — это текст
  // конкретного приложения, и владелец волен переписать его целиком.
  await expect(page.getByTestId("steps-heading")).toBeVisible()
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

// Живая проверка глазами обычно ловит две вещи, которые сборка и типы не
// видят вовсе: расхождение гидрации (страница отрисовалась дважды по-разному
// — сервер и клиент разошлись) и ошибку Base UI про nativeButton, когда
// Button отрисован как ссылка (render={<Link/>}) без nativeButton={false} —
// сообщение уходит только в консоль живого браузера, ни сборка, ни типы его
// не видят. Слушатели вешаем до входа: гидрация лендинга происходит сразу
// после signIn, и подписавшись позже, мы бы эту первую отрисовку пропустили.
test("консоль браузера остаётся чистой на лендинге и после смены темы", async ({
  page,
}) => {
  const errors: string[] = []
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text())
  })
  page.on("pageerror", (err) => errors.push(String(err)))

  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  await page.getByTestId("theme-emerald").click()
  await page.getByRole("button", { name: "Вернуть тему проекта" }).click()

  expect(errors, errors.join("\n")).toEqual([])
})

// Витрина держит таблицу и сетку карточек-метрик — как раз то, что первым
// вылезает за край на узком экране, пока десктопный прогон об этом молчит.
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
