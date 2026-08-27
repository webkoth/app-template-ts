"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { prisma } from "@/lib/db"
import type { FormState } from "@/lib/form"
import { requireRole } from "@/lib/auth/session"
import { writeAudit } from "@/lib/auth/audit"
import { parseDateInputValue } from "@/lib/domain/dates"
import {
  MAX_AMOUNT_MINOR,
  formatMoney,
  parseMoneyToMinor,
} from "@/lib/domain/money"
import { CATEGORIES } from "@/lib/domain/expenses"

// Деньги приходят строкой из формы. Разбор — только parseMoneyToMinor:
// Number("12,34") даёт NaN, и через float сумма всё равно поехала бы.
const schema = z.object({
  date: z.string(),
  title: z.string().trim().min(1, "Укажи назначение"),
  category: z.enum(CATEGORIES),
  amount: z.string(),
})

export async function createExpense(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const actor = await requireRole("editor")
  const values = {
    date: String(formData.get("date") ?? ""),
    title: String(formData.get("title") ?? ""),
    category: String(formData.get("category") ?? ""),
    amount: String(formData.get("amount") ?? ""),
  }
  // Схема читает из formData, а не из values: values уже прогнаны через
  // String(), и на этом теряется возможность отличить строку от файла или
  // отсутствующего поля. Упрощать до safeParse(values) не надо — проверка
  // типов ослабнет незаметно.
  const parsed = schema.safeParse({
    date: formData.get("date"),
    title: formData.get("title"),
    category: formData.get("category"),
    amount: formData.get("amount"),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, values }
  }

  // Сумма разбирается отдельно, а не цепочкой transform+refine внутри схемы:
  // так сообщение об ошибке пишется там же, где принимается решение,
  // и тип на выходе остаётся числом без хитростей вывода типов.
  // Разбор даты — через доменный модуль, а не new Date по месту: строка
  // «2026-02-31» проходит проверку формата, но движок молча переносит её
  // на 3 марта. parseDateInputValue такую сверку делает.
  const date = parseDateInputValue(parsed.data.date)
  if (date === null) {
    // Введённое эхом в тексте ошибки, а не только в values: поле
    // type="date" не умеет показать невалидную строку — браузер отдаёт
    // пустое значение. Без эха человек видит пустое поле и сообщение,
    // которому нечего пояснять.
    return { error: `Дата «${values.date}» не похожа на дату`, values }
  }

  const amountMinor = parseMoneyToMinor(parsed.data.amount)
  if (amountMinor === null) return { error: "Сумма не похожа на число", values }
  if (amountMinor <= 0)
    return { error: "Сумма должна быть больше нуля", values }
  // Граница не выдумана: amountMinor хранится как Int, а это int4 в
  // PostgreSQL — 2 147 483 647 копеек. Без этой проверки сумма прошла бы
  // разбор и упала в базе ошибкой драйвера, которую специалисту читать
  // нечем. Нужны суммы больше — это BigInt в схеме, отдельное решение.
  if (amountMinor > MAX_AMOUNT_MINOR) {
    return {
      error: `Сумма больше предельной (${formatMoney(MAX_AMOUNT_MINOR)})`,
      values,
    }
  }

  const expense = await prisma.expense.create({
    data: {
      date,
      title: parsed.data.title,
      category: parsed.data.category,
      amountMinor,
    },
  })
  await writeAudit(
    actor.login,
    "create",
    "Expense",
    expense.id,
    `${expense.category}, ${expense.amountMinor} коп.`
  )
  revalidatePath("/expenses")
  return { success: "Расход добавлен" }
}
