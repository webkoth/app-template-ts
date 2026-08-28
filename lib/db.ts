import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { env } from "@/lib/env"

// Единственная точка доступа к Prisma в коде приложения. Standalone-скрипты
// вроде prisma/seed.ts — допустимое исключение.
//
// С Prisma 7 клиент соединяется через driver adapter: адреса базы в
// schema.prisma больше нет, и подключение собирается здесь, из env.
//
// Клиент кладётся на globalThis: в dev Next перезагружает модули на каждой
// правке, и без этого пул соединений рос бы до отказа базы.
//
// NODE_ENV читается здесь напрямую, а не через lib/env.ts, и это
// единственное разрешённое исключение из правила о единственной точке.
// Причина: NODE_ENV задаёт инструмент сборки, а не .env. В схему
// конфигурации он не входит — там переменные, которые заполняет человек.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
  })

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
