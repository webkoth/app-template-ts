import { cache } from "react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import type { Role } from "@prisma/client"
import { prisma } from "@/lib/db"
import { env } from "@/lib/env"
import { AUTH_COOKIE, verifySessionToken } from "@/lib/auth/token"
import { ROLES, type RoleName } from "@/lib/domain/roles"

export interface SessionUser {
  id: string
  login: string
  name: string
  role: Role
}

// Ранг ролей — порядок в ROLES. Сравнение по индексу, а не по строке:
// «больше прав» иначе пришлось бы выражать заново в каждой проверке.
//
// Аннотации типа здесь намеренно нет: выведенный литеральный тип заставляет
// компилятор ругаться, если в схему добавят роль, а в ROLES забудут. С
// аннотацией readonly string[] эта проверка гаснет.
const RANK = ROLES

/**
 * Пользователь текущей сессии или null. cache() держит один запрос к базе
 * на весь рендер: страница и её server actions спрашивают многократно.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(AUTH_COOKIE)?.value
  const claims = verifySessionToken(token, env.APP_AUTH_SECRET)
  if (!claims) return null

  // Токен несёт логин, а не идентификатор: роль и статус читаются из БД
  // на каждом запросе, поэтому смена роли и отключение действуют сразу.
  const user = await prisma.user.findUnique({ where: { login: claims.login } })
  if (!user || user.status !== "active") return null

  // Отзыв сессий: подпись у отозванной куки остаётся верной, поэтому
  // проверка обязана быть здесь, а не в гейте.
  //
  // issuedAt уже в миллисекундах — умножать не на что. Лишнее ×1000 сделало
  // бы условие невыполнимым при любых данных, и отключение учётной записи
  // перестало бы выгонять, продолжая выглядеть сделанным.
  if (
    user.sessionsValidFrom &&
    claims.issuedAt < user.sessionsValidFrom.getTime()
  ) {
    return null
  }

  return { id: user.id, login: user.login, name: user.name, role: user.role }
})

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) redirect("/login")
  return user
}

export async function requireRole(min: RoleName): Promise<SessionUser> {
  const user = await requireUser()
  const need = RANK.indexOf(min)
  const has = RANK.indexOf(user.role)

  // Неизвестная роль — отказ, а не пропуск. Без этой проверки indexOf вернул
  // бы -1, и условие «has < -1» оказалось бы ложным для любой существующей
  // роли: разграничение пустило бы каждого вместо того, чтобы не пустить
  // никого. Ошибка настройки обязана закрывать доступ, а не открывать.
  if (need < 0 || has < 0 || has < need) {
    // В журнал аудита не пишем — там мутации данных, а это отказ. Но в
    // серверный лог попасть обязано: иначе о попытках обойти права не
    // узнает никто, а посмотреть их можно по инструкции docs/workflows/logs.md.
    console.warn(
      `доступ отклонён: ${user.login} (${user.role}) требовалось ${min}`
    )
    redirect("/")
  }
  return user
}
