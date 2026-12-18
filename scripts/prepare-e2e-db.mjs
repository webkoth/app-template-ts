// Подготовка базы для e2e: накатывает миграции на DATABASE_URL_E2E.
// Запускается автоматически перед `npm run test:e2e` (npm-хук pretest:e2e).
//
// Отдельная база нужна потому, что e2e-тесты создают и меняют данные по
// ходу прогона — гонять их против рабочей базы нельзя.
//
// В CI база и так одноразовая (контейнер postgres), поэтому там шаг холостой:
// миграции накатывает сам workflow.
import { checkTestDatabase } from "./test-database.mjs"
import { execFileSync } from "node:child_process"

try {
  process.loadEnvFile()
} catch {
  // В CI переменные заданы окружением workflow.
}

const url = process.env.DATABASE_URL_E2E
if (!url) {
  if (process.env.CI) {
    console.log("E2e: DATABASE_URL_E2E не задан, в CI это норма — пропускаем.")
    process.exit(0)
  }
  console.error(
    "E2e: не задан DATABASE_URL_E2E.\n" +
      "Заведите отдельную базу (createdb apptemplate_e2e) и пропишите её в .env —\n" +
      "см. README, раздел «Тесты». Против рабочей базы e2e гонять нельзя."
  )
  process.exit(1)
}

checkTestDatabase(process.env.DATABASE_URL, url)
console.log("E2e: накатываю миграции на тестовую базу…")
try {
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "inherit",
  })
} catch {
  console.error(
    "\nE2e: миграции не накатились. Обычная причина — базы не существует.\n" +
      "Создайте её: createdb apptemplate_e2e"
  )
  process.exit(1)
}
