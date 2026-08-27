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
import { RoleCell } from "./role-cell"
import { StatusCell } from "./status-cell"
import { UserForm } from "./user-form"

export default async function UsersPage() {
  await requireRole("admin")
  const users = await prisma.user.findMany({ orderBy: { login: "asc" } })

  return (
    <PageMain>
      <h1 className="text-xl font-medium">Пользователи</h1>
      <div className="mt-6">
        <UserForm />
      </div>
      <Table className="mt-8">
        <TableHeader>
          <TableRow>
            <TableHead>Логин</TableHead>
            <TableHead>Имя</TableHead>
            <TableHead>Статус</TableHead>
            <TableHead>Роль</TableHead>
            <TableHead>Последний вход</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell>{u.login}</TableCell>
              <TableCell>{u.name}</TableCell>
              <TableCell>
                <StatusCell id={u.id} status={u.status} />
              </TableCell>
              <TableCell>
                <RoleCell id={u.id} role={u.role} />
              </TableCell>
              <TableCell>
                {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </PageMain>
  )
}
