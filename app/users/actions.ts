"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { prisma } from "@/lib/db"
import type { FormState } from "@/lib/form"
import { requireRole } from "@/lib/auth/session"
import { hashPassword, validatePassword } from "@/lib/auth/password"
import { writeAudit } from "@/lib/auth/audit"
import { ROLES } from "@/lib/domain/roles"

const createSchema = z.object({
  login: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Логин короче двух символов")
    .regex(
      /^[a-z0-9._-]+$/,
      "Логин — латиница, цифры, точка, дефис, подчёркивание"
    ),
  name: z.string().trim().min(1, "Укажи имя"),
  role: z.enum(ROLES),
  password: z.string(),
})

export async function createUser(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const actor = await requireRole("admin")
  // Введённое возвращается вместе с любой ошибкой: React сбрасывает
  // неконтролируемые поля после server action, и без этого форму из
  // четырёх полей пришлось бы набирать заново из-за одной опечатки.
  // Пароль не возвращаем никогда — он не должен уезжать обратно в разметку.
  const values = {
    login: String(formData.get("login") ?? ""),
    name: String(formData.get("name") ?? ""),
  }
  const parsed = createSchema.safeParse({
    login: formData.get("login"),
    name: formData.get("name"),
    role: formData.get("role"),
    password: formData.get("password"),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, values }
  }

  // Политика пароля — из lib/auth/password.ts, а не длиной в схеме Zod.
  // Иначе правило «пароль из одних цифр не годится» существовало бы только
  // в модуле, а форма, которая заводит учётные записи, его не применяла бы.
  const passwordError = validatePassword(parsed.data.password)
  if (passwordError) return { error: passwordError, values }

  const exists = await prisma.user.findUnique({
    where: { login: parsed.data.login },
  })
  if (exists) return { error: "Такой логин уже занят", values }

  const user = await prisma.user.create({
    data: {
      login: parsed.data.login,
      name: parsed.data.name,
      role: parsed.data.role,
      passwordHash: hashPassword(parsed.data.password),
    },
  })
  // Пароль в detail не пишется никогда.
  await writeAudit(actor.login, "create", "User", user.id, `роль ${user.role}`)
  revalidatePath("/users")
  return { success: `Учётная запись ${user.login} создана` }
}

const roleSchema = z.object({
  id: z.string().min(1),
  role: z.enum(ROLES),
})

const statusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["active", "disabled"]),
})

export async function changeRole(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const actor = await requireRole("admin")
  const parsed = roleSchema.safeParse({
    id: formData.get("id"),
    role: formData.get("role"),
  })
  if (!parsed.success) return { error: "Неверные данные" }

  if (parsed.data.id === actor.id && parsed.data.role !== "admin") {
    return { error: "Нельзя снять права администратора с самого себя" }
  }

  const user = await prisma.user.update({
    where: { id: parsed.data.id },
    data: { role: parsed.data.role },
  })
  await writeAudit(
    actor.login,
    "change-role",
    "User",
    user.id,
    `→ ${user.role}`
  )
  revalidatePath("/users")
  return { success: "Роль изменена" }
}

export async function changeStatus(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const actor = await requireRole("admin")
  const parsed = statusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  })
  if (!parsed.success) return { error: "Неверные данные" }

  if (parsed.data.id === actor.id && parsed.data.status === "disabled") {
    return { error: "Нельзя отключить самого себя" }
  }

  const disabling = parsed.data.status === "disabled"
  const user = await prisma.user.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      // Отключение обязано выгонять немедленно. Без этой отметки человек
      // с уже выданной кукой продолжал бы работать до её истечения — то
      // есть отключение выглядело бы сделанным, ничего не сделав.
      // sessionsValidFrom проверяет getSessionUser при каждом запросе.
      //
      // При возврате доступа отметка НЕ снимается, и undefined здесь
      // означает «не трогать», а не «очистить». Это осознанно: сессии,
      // отозванные при отключении, обязаны остаться мёртвыми — иначе
      // старая кука ожила бы вместе с учётной записью, и отключение
      // переставало бы что-либо гарантировать задним числом. Человек
      // входит заново, это одно действие.
      sessionsValidFrom: disabling ? new Date() : undefined,
    },
  })
  await writeAudit(
    actor.login,
    disabling ? "disable" : "enable",
    "User",
    user.id
  )
  revalidatePath("/users")
  return {
    success: disabling ? "Учётная запись отключена" : "Доступ возвращён",
  }
}
