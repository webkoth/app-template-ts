import { prisma } from "@/lib/db"
import { requireRole } from "@/lib/auth/session"
import { formatDateTime } from "@/lib/domain/dates"
import { PageMain } from "@/components/page-main"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// Последние 200 записей. Постраничность появится, когда журнал перерастёт
// экран — раньше это лишний код.
const LIMIT = 200

export default async function AuditPage() {
  await requireRole("admin")
  const rows = await prisma.auditLog.findMany({
    orderBy: { ts: "desc" },
    take: LIMIT,
  })

  return (
    <PageMain>
      <h1 className="text-xl font-medium">Журнал</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Последние {LIMIT} записей. Каждая мутация данных попадает сюда.
      </p>
      <Table className="mt-6">
        <TableHeader>
          <TableRow>
            <TableHead>Когда</TableHead>
            <TableHead>Кто</TableHead>
            <TableHead>Что</TableHead>
            <TableHead>Объект</TableHead>
            <TableHead>Подробности</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {/*
            Пустая таблица из одних заголовков читается как поломка. Строка
            о том, что записей нет, отличает «пусто» от «сломано» — на
            свежем контуре это первое, что увидит человек.
          */}
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-muted-foreground">
                Записей пока нет.
              </TableCell>
            </TableRow>
          ) : null}
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{formatDateTime(r.ts)}</TableCell>
              <TableCell>{r.actor}</TableCell>
              <TableCell>{r.action}</TableCell>
              <TableCell>
                {r.entity} {r.entityId}
              </TableCell>
              <TableCell>{r.detail || "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </PageMain>
  )
}
