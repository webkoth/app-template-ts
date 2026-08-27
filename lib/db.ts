import { PrismaClient } from "@prisma/client"

// Единственная точка доступа к Prisma в коде приложения. Standalone-скрипты
// вроде prisma/seed.ts — допустимое исключение.
//
// Клиент кладётся на globalThis: в dev Next перезагружает модули на каждой
// правке, и без этого пул соединений рос бы до отказа базы.
//
// NODE_ENV читается здесь напрямую, а не через lib/env.ts, и это
// единственное разрешённое исключение из правила о единственной точке.
// Причина: NODE_ENV задаёт инструмент сборки, а не .env. В схему
// конфигурации он не входит — там переменные, которые заполняет человек.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
