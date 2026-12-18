import { defineConfig } from "prisma/config"

// Конфигурация Prisma CLI: миграции, интроспекция, сид. С седьмой версии
// адрес базы в schema.prisma не задаётся — он нужен здесь.
//
// Это обвязка, работающая вне приложения, поэтому окружение она читает сама,
// как playwright.config.ts и scripts/*.mjs (см. AGENTS.md). Через lib/env.ts
// нельзя: тот проверяет весь набор переменных разом и падал бы на командах,
// которым нужен только адрес базы.
try {
  process.loadEnvFile()
} catch {
  // Файла нет — норма в CI и на сервере, где переменные заданы иначе.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Уже заданная переменная сильнее .env: подготовка тестовой базы
    // (scripts/prepare-e2e-db.mjs) передаёт сюда адрес базы e2e именно так.
    // generate работает до создания .env. Команды миграции сами требуют URL.
    url: process.env.DATABASE_URL,
  },
  migrations: {
    // Раньше эта строка жила в package.json#prisma — единственное, что там
    // оставалось от конфигурации Prisma.
    seed: "tsx prisma/seed.ts",
  },
})
