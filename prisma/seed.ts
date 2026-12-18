import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { env } from "../lib/env"
import { hashPassword } from "../lib/auth/password"
import { CATEGORIES } from "../lib/domain/expenses"

// Демо-данные только локально. На боевом контуре выдуманные расходы
// кто-нибудь примет за настоящие, и заметить подделку будет нечем.
//
// Клиент свой, а не из lib/db.ts: сид — standalone-скрипт под tsx. С Prisma 7
// соединение идёт через driver adapter, адрес — из lib/env.ts, как и везде
// в коде приложения.
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
})

async function main() {
  // Окружение — только через lib/env.ts, как и везде в проекте. Сид
  // запускается отдельным процессом под tsx, и .env подхватывает тот же
  // модуль: второй способ чтения окружения здесь означал бы, что правило
  // «единственная точка» держится на честном слове.
  const local = env.APP_ENV === "local"

  const login = env.APP_BOOTSTRAP_LOGIN.toLowerCase()
  const password = env.APP_BOOTSTRAP_PASSWORD
  if (
    local &&
    login.trim() &&
    password.trim() &&
    (await prisma.user.count()) === 0
  ) {
    await prisma.user.upsert({
      where: { login },
      update: {},
      create: {
        login,
        name: env.APP_BOOTSTRAP_NAME,
        role: "admin",
        passwordHash: hashPassword(password),
      },
    })
    console.log(`Seed: учётная запись ${login} на месте`)
  } else {
    console.log("Seed: создание учётной записи администратора пропущено")
  }

  if (!local) {
    console.log("Seed: APP_ENV=production, демо-данные пропущены")
    return
  }

  if ((await prisma.expense.count()) > 0) {
    console.log("Seed: расходы уже есть, демо-данные пропущены")
    return
  }

  const day = 24 * 60 * 60 * 1000
  const now = Date.now()
  await prisma.expense.createMany({
    data: [
      {
        title: "Подписка на трекер",
        category: CATEGORIES[0],
        amountMinor: 249000,
        date: new Date(now - 2 * day),
      },
      {
        title: "Монитор",
        category: CATEGORIES[1],
        amountMinor: 3199000,
        date: new Date(now - 9 * day),
      },
      {
        title: "Курьерская доставка",
        category: CATEGORIES[2],
        amountMinor: 45000,
        date: new Date(now - 14 * day),
      },
    ],
  })
  console.log("Seed: создано 3 демо-расхода")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
