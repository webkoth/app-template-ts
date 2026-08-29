import { expect, test, type Page } from "@playwright/test"
import { makeUser, prisma, signIn } from "./helpers"

// Next.js App Router рендерит собственный announcer в теневом DOM —
// <div role="alert"> для скринридеров, всегда на странице и не зависящий
// от сообщений формы. page.getByRole("alert") видит оба элемента и падает
// со strict-mode violation. Сужаем областью, а не тегом: announcer лежит
// вне формы, а тег ошибки в разных местах приложения разный (например,
// в role-cell.tsx это <span>) — привязка к тегу однажды снова зацепит
// announcer или вовсе перестанет находить сообщение.
function alert(page: Page) {
  return page.locator("form").getByRole("alert")
}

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
  await expect(alert(page)).toHaveText("Неверный логин или пароль")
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
    // React сбрасывает несвязанные (без defaultValue) поля формы в момент
    // старта action — раньше, чем предыдущий запрос успевает ответить. Без
    // ожидания «Войти» между попытками это иногда стирает только что
    // введённый пароль, и в базу уходит пустое поле раньше своего срока.
    await expect(page.getByRole("button", { name: "Войти" })).toBeEnabled()
    await page.getByLabel("Логин").fill(victim.login)
    await page.getByLabel("Пароль").fill(`не тот пароль ${attempt}`)
    await page.getByRole("button", { name: "Войти" }).click()
    await expect(alert(page)).toBeVisible()
  }
  await expect(alert(page)).toHaveText(/Слишком много попыток/)

  // Даже верный пароль теперь не пускает — блокировка про логин, а не про
  // конкретную попытку.
  await page.getByLabel("Пароль").fill(victim.password)
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(alert(page)).toHaveText(/Слишком много попыток/)
})

// Забыть requireUser на новой странице легко, а заметить нечем: экран
// просто откроется тому, кому не должен. Этот тест обходит все маршруты
// навигации и ловит пропущенную проверку на любом из них.
const GUARDED = [
  { path: "/", min: "viewer" },
  { path: "/expenses", min: "viewer" },
  { path: "/docs", min: "viewer" },
  { path: "/design", min: "viewer" },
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
  await expect(alert(page)).toBeVisible()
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
