"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/db"
import type { FormState } from "@/lib/form"
import { verifyPassword, hashPassword } from "@/lib/auth/password"
import { setSessionCookie, clearSessionCookie } from "@/lib/auth/cookie"
import { BY_ADDRESS, BY_LOGIN, createLimiter } from "@/lib/auth/rate-limit"
import { writeAudit } from "@/lib/auth/audit"
import { env } from "@/lib/env"

const schema = z.object({
  login: z.string().trim().min(1, "Укажи логин"),
  password: z.string().min(1, "Укажи пароль"),
})

// Два счётчика, а не один. По логину строго — не дать подобрать пароль
// конкретному человеку. По адресу мягко — за одним адресом стоит NAT, и
// жёсткий порог оставил бы без входа весь офис из-за чужих опечаток.
const byLogin = createLimiter(BY_LOGIN)
const byAddress = createLimiter(BY_ADDRESS)

// Один текст на «нет такого логина» и «неверный пароль». Разные тексты
// подсказывают подбирающему, какие логины существуют.
const REFUSED = "Неверный логин или пароль"

// Отказ занимает не меньше этого времени. Без выравнивания время ответа
// само выдаёт, существует ли логин: на существующем считается scrypt
// (десятки миллисекунд), на несуществующем происходит ранний выход.
const REJECT_DELAY_MS = 400

function minutes(ms: number): number {
  return Math.max(1, Math.ceil(ms / 60_000))
}

/** Отказ с выровненным временем ответа и сохранением введённого логина. */
async function refuse(
  started: number,
  message: string,
  login: string
): Promise<FormState> {
  const spent = Date.now() - started
  if (spent < REJECT_DELAY_MS) {
    await new Promise((done) => setTimeout(done, REJECT_DELAY_MS - spent))
  }
  return { error: message, values: { login } }
}

/**
 * Адрес клиента. Берётся X-Real-IP, который nginx ставит из $remote_addr —
 * то есть из адреса сокета, подделать его через заголовок нельзя.
 *
 * X-Forwarded-For для этого не годится: nginx дописывает реальный адрес в
 * конец уже пришедшей цепочки, а не заменяет её. Значит первый сегмент —
 * это то, что прислал сам клиент, и счётчик по адресу обходился бы сменой
 * заголовка на каждом запросе. Если читать XFF, то только последний
 * сегмент — он проставлен прокси.
 */
async function clientAddress(): Promise<string> {
  const h = await headers()
  const real = h.get("x-real-ip")?.trim()
  if (real) return real
  const chain = h.get("x-forwarded-for")
  return chain?.split(",").pop()?.trim() || "unknown"
}

export async function login(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const started = Date.now()
  const parsed = schema.safeParse({
    login: formData.get("login"),
    password: formData.get("password"),
  })
  // Возврат до выравнивания времени — единственный такой путь, и он
  // безопасен: ветка срабатывает только на форме самих данных (пустое
  // поле), до любого обращения к базе и до упоминания конкретной учётной
  // записи. По времени отсюда узнаётся лишь то, что отправитель и так
  // знает — прислал ли он пустое поле.
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0].message,
      values: { login: String(formData.get("login") ?? "") },
    }
  }

  const login = parsed.data.login.toLowerCase()
  const address = await clientAddress()

  const wait = Math.max(
    byLogin.retryAfter(login),
    byAddress.retryAfter(address)
  )
  if (wait > 0) {
    return refuse(
      started,
      `Слишком много попыток. Попробуй через ${minutes(wait)} мин.`,
      login
    )
  }

  await bootstrapAdminIfEmpty()

  const user = await prisma.user.findUnique({ where: { login } })
  if (
    !user ||
    user.status !== "active" ||
    !user.passwordHash ||
    !verifyPassword(parsed.data.password, user.passwordHash)
  ) {
    // Блокировка обязана быть видна снаружи: журнал аудита пишет мутации,
    // а это отказ. Без строки в серверном логе о переборе не узнает никто —
    // смотреть его можно по инструкции docs/workflows/logs.md.
    if (byLogin.fail(login)) {
      console.warn(`вход заблокирован по логину: ${login}`)
    }
    if (byAddress.fail(address)) {
      console.warn(`вход заблокирован по адресу: ${address}`)
    }
    return refuse(started, REFUSED, login)
  }

  byLogin.reset(login)
  byAddress.reset(address)
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  })
  // setSessionCookie сама собирает и подписывает токен: место, где решается
  // срок жизни и флаги куки, в проекте ровно одно.
  await setSessionCookie(user.login, env.APP_AUTH_SECRET)
  await writeAudit(user.login, "login", "User", user.id)
  redirect("/")
}

export async function logout(): Promise<void> {
  await clearSessionCookie()
  redirect("/login")
}

/**
 * Ленивый bootstrap первой учётной записи: работает только при пустой таблице.
 * Так первый вход возможен без ручного захода в базу, а на живом
 * контуре с людьми переменные уже ничего не делают.
 */
let tableKnownNonEmpty = false

async function bootstrapAdminIfEmpty(): Promise<void> {
  // Один процесс на контур, поэтому флага в памяти достаточно: после
  // первого же непустого ответа лишний запрос на каждый вход не нужен.
  if (tableKnownNonEmpty) return

  const { APP_BOOTSTRAP_LOGIN, APP_BOOTSTRAP_PASSWORD, APP_BOOTSTRAP_NAME } =
    env
  if (!APP_BOOTSTRAP_LOGIN || !APP_BOOTSTRAP_PASSWORD) return
  if ((await prisma.user.count()) > 0) {
    tableKnownNonEmpty = true
    return
  }

  try {
    await prisma.user.create({
      data: {
        login: APP_BOOTSTRAP_LOGIN.toLowerCase(),
        name: APP_BOOTSTRAP_NAME,
        role: "admin",
        passwordHash: hashPassword(APP_BOOTSTRAP_PASSWORD),
      },
    })
  } catch (e) {
    // Два одновременных входа на пустой базе видят count() == 0 оба, и
    // второй упирается в уникальный индекс. Это не авария: запись уже
    // создана, продолжаем вход обычным путём. Без перехвата человек,
    // дважды нажавший «Войти» на чистом контуре, получил бы падение.
    if (
      !(e instanceof Prisma.PrismaClientKnownRequestError) ||
      e.code !== "P2002"
    ) {
      throw e
    }
  }
  tableKnownNonEmpty = true
}
