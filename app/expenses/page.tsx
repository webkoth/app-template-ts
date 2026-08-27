import { prisma } from "@/lib/db"
import { getSessionUser, requireUser } from "@/lib/auth/session"
import { formatDate, toDateInputValue } from "@/lib/domain/dates"
import { formatMoney } from "@/lib/domain/money"
import { total, totalByCategory } from "@/lib/domain/expenses"
import { PageMain } from "@/components/page-main"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ExpenseForm } from "./expense-form"

export default async function ExpensesPage() {
  await requireUser()
  const user = await getSessionUser()
  const canWrite = user?.role === "editor" || user?.role === "admin"

  const rows = await prisma.expense.findMany({ orderBy: { date: "desc" } })
  const byCategory = totalByCategory(rows)

  return (
    <PageMain>
      <h1 className="text-xl font-medium">Расходы</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Образцовый раздел: по нему строятся новые фичи. Когда появится первая
        настоящая — этот раздел удаляется, строка в CHECKLIST.md об этом
        напоминает.
      </p>

      {canWrite ? (
        <div className="mt-6">
          <ExpenseForm today={toDateInputValue(new Date())} />
        </div>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Всего</CardDescription>
            <CardTitle className="text-lg">
              {formatMoney(total(rows))}
            </CardTitle>
          </CardHeader>
        </Card>
        {byCategory.map((c) => (
          <Card key={c.category}>
            <CardHeader>
              {/*
                Округление живёт здесь: домен отдаёт точную долю. Проценты
                округляются независимо друг от друга, поэтому сложенные
                глазами могут дать не ровно 100 — восемь равных категорий
                покажут по 13%. Компенсировать это не нужно: карточки
                читают по одной, а метод наибольших остатков в образцовом
                коде стоит дороже, чем польза от ровной суммы.
              */}
              <CardDescription>
                {c.category} · {Math.round(c.share * 100)}%
              </CardDescription>
              <CardTitle className="text-lg">
                {formatMoney(c.amountMinor)}
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Table className="mt-8">
        <TableHeader>
          <TableRow>
            <TableHead>Дата</TableHead>
            <TableHead>Назначение</TableHead>
            <TableHead>Категория</TableHead>
            <TableHead className="text-right">Сумма</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-muted-foreground">
                {canWrite
                  ? "Пока ничего не добавлено — заполни форму выше."
                  : "Пока ничего не добавлено."}
              </TableCell>
            </TableRow>
          ) : null}
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{formatDate(r.date)}</TableCell>
              <TableCell>{r.title}</TableCell>
              <TableCell>{r.category}</TableCell>
              <TableCell className="text-right">
                {formatMoney(r.amountMinor)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </PageMain>
  )
}
