import { checkTestDatabase } from "../../scripts/test-database.mjs"

// Единственное место, где решается, в какую базу ходят e2e.
// Импортируется и playwright.config.ts (задаёт окружение dev-серверу), и
// helpers.ts (прямые запросы из тестов). Если бы каждый решал сам, сервер и
// тест разъехались бы по разным базам и половина проверок искала данные не там.

// Плейрайт не подхватывает .env сам; Node 21+ умеет нативно.
try {
  process.loadEnvFile()
} catch {
  // В CI переменные заданы окружением workflow.
}

/**
 * Адрес базы для e2e.
 *
 * Локально требуется отдельная база и заданный `DATABASE_URL_E2E` — без него
 * бросаем. Это не перестраховка: e2e-тесты создают и меняют данные по ходу
 * прогона, и делать это в рабочей базе нельзя — это либо испортит реальные
 * данные, либо тесты будут мешать друг другу и разработке.
 *
 * В CI база и так одноразовая (контейнер postgres, `apptemplate_test`),
 * поэтому там достаточно обычного `DATABASE_URL`.
 */
export function e2eDatabaseUrl(): string {
  const e2e = process.env.DATABASE_URL_E2E
  checkTestDatabase(process.env.DATABASE_URL, e2e)
  if (e2e) return e2e

  const main = process.env.DATABASE_URL
  if (process.env.CI) {
    if (main) return main
    throw new Error("E2e: не заданы ни DATABASE_URL_E2E, ни DATABASE_URL")
  }

  throw new Error(
    "E2e: не задан DATABASE_URL_E2E.\n" +
      "Эти тесты создают и меняют данные по ходу прогона — гонять их против " +
      "рабочей базы нельзя.\n" +
      "Заведите отдельную базу и пропишите её в .env — см. README, раздел «Тесты»."
  )
}
