import { expect, type Page } from "@playwright/test"
import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { hashPassword } from "../../lib/auth/password"
import { e2eDatabaseUrl } from "./db-url"

// Тот же адрес, что playwright.config задаёт серверу. Если бы каждый решал
// сам, тест писал бы в одну базу, а приложение читало из другой.
// С Prisma 7 адрес передаётся driver adapter'ом: опции datasources больше нет.
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: e2eDatabaseUrl() }),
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
