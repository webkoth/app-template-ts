import { expect, test } from "@playwright/test"
import { makeUser, signIn } from "./helpers"

test("страница дизайна открывается и показывает графики", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)

  await page.goto("/design")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  // .recharts-surface — устойчивый селектор графика: у trecharts это класс
  // корневого <svg> любого типа диаграммы (Bar/Line/Pie), а собственного
  // testid ни recharts, ни components/ui/chart.tsx не проставляют.
  await expect(page.locator(".recharts-surface")).toHaveCount(3)
})

// Превью — единственное, ради чего на этой странице вообще есть клиентский
// код для темы (перенесено сюда из tests/e2e/landing.spec.ts вместе с
// ThemePicker: страница дизайна — единственное место, где он теперь стоит).
// Если инъекция <style> перестанет работать, страница останется целой на
// вид, и заметить это будет нечем.
test("клик по теме меняет применённый токен", async ({ page }) => {
  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)
  await page.goto("/design")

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

// Живая проверка глазами обычно ловит то, что сборка и типы не видят
// вовсе: расхождение гидрации, когда сервер и клиент отрисовали разное.
// Клиентских компонентов здесь на порядок больше, чем на лендинге — диалог,
// выпадающее меню с поддменю, вкладки, подсказка, графики, — и расхождения
// проявляются именно тут, если проявятся вообще (так уже нашёлся один: у
// components/ui/progress.tsx ProgressValue без явной locale форматирует
// проценты по-разному на сервере и в браузере, см. showcase-data.tsx).
// Слушатели вешаем до перехода: гидрация страницы происходит сразу после
// page.goto.
test("консоль браузера остаётся чистой на странице дизайна", async ({
  page,
}) => {
  const errors: string[] = []
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text())
  })
  page.on("pageerror", (err) => errors.push(String(err)))

  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)
  await page.goto("/design")

  await page.getByTestId("theme-emerald").click()
  await page.getByRole("button", { name: "Вернуть тему проекта" }).click()

  await page.getByRole("button", { name: "Удалить расход" }).click()
  await page.getByRole("button", { name: "Отмена" }).click()

  await page.getByRole("tab", { name: "Архив" }).click()

  await page.getByRole("button", { name: "Действия" }).click()
  await page.keyboard.press("Escape")

  expect(errors, errors.join("\n")).toEqual([])
})

// Витрина держит таблицы, карточки-метрики и графики — то, что первым
// вылезает за край на узком экране, пока десктопный прогон об этом молчит.
test("на мобильной ширине страница дизайна не даёт горизонтальной прокрутки", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })

  const user = await makeUser("viewer")
  await signIn(page, user.login, user.password)
  await page.goto("/design")

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  // Допуск в 1px — округление субпиксельных значений в разных браузерах.
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1)
})
