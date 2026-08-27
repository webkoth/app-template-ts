import { defineConfig } from "@playwright/test"
import { e2eDatabaseUrl } from "./tests/e2e/db-url"

// Порт берётся из окружения: на машине разработчика 3000 нередко занят
// сервером другого проекта, а reuseExistingServer молча подключился бы к нему
// — тесты пошли бы против чужого приложения и падали необъяснимо.
const PORT = process.env.E2E_PORT ?? "3000"
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Один воркер — обязательно, а не для экономии. Все e2e работают с одной
  // базой, и при параллельном прогоне воркеры дерутся и за неё, и за один
  // сервер — тесты начинают падать необъяснимо, а состояние базы портится
  // насовсем; ретраи это не лечат.
  workers: 1,
  use: { baseURL: BASE_URL },
  webServer: {
    // В CI гоняем против production-сборки, локально — против dev-сервера
    command: process.env.CI
      ? `npm run build && npm run start -- -p ${PORT}`
      : `npm run dev -- -p ${PORT}`,
    url: BASE_URL,
    // Сервер поднимается всегда свой, даже локально. Переиспользование чужого
    // тихо ломает две вещи разом: он может оказаться приложением другого
    // проекта (порт 3000 занят — тесты идут против него и падают
    // необъяснимо), а главное — он может смотреть в другую базу, и тогда
    // тест пишет в одну базу, а приложение читает из другой. Цена —
    // несколько секунд на старт.
    reuseExistingServer: false,
    // Сервер обязан смотреть в ту же базу, что и сами тесты.
    env: { DATABASE_URL: e2eDatabaseUrl() },
    timeout: 180_000,
  },
})
