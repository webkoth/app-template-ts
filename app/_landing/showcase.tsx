import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

/**
 * Витрина: те же элементы, из которых собраны /expenses и /users. Смысл в
 * том, чтобы человек увидел не палитру, а рабочие состояния — включая
 * ошибку валидации и пустую таблицу, которые обычно замечают поздно.
 */
function Section({
  title,
  note,
  children,
}: {
  title: string
  note: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  )
}

const ROWS = [
  { date: "28.08.2026", title: "Подписка на трекер", sum: "2 490,00 ₽" },
  { date: "21.08.2026", title: "Монитор", sum: "31 990,00 ₽" },
  { date: "14.08.2026", title: "Курьерская доставка", sum: "450,00 ₽" },
]

export function Showcase() {
  return (
    <div className="flex flex-col gap-10">
      <Section title="Кнопки" note="Главное действие, второстепенное, опасное.">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Добавить</Button>
          <Button variant="secondary">Вторичная</Button>
          <Button variant="outline">С рамкой</Button>
          <Button variant="ghost">Призрак</Button>
          <Button variant="destructive">Удалить</Button>
          <Button variant="link">Ссылка</Button>
          <Button disabled>Недоступна</Button>
        </div>
      </Section>

      <Section
        title="Поля и ошибки"
        note="Ошибка возвращается формой, а не бросается: так устроены все мутации."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-2">
            <Label htmlFor="showcase-title">Назначение</Label>
            <Input id="showcase-title" defaultValue="Подписка на трекер" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="showcase-amount">Сумма</Label>
            <Input
              id="showcase-amount"
              aria-invalid
              defaultValue="двенадцать"
            />
          </div>
          <Button>Сохранить</Button>
        </div>
        <p className="text-sm text-destructive">Сумма не похожа на число</p>
      </Section>

      <Section title="Роли и статусы" note="Права: viewer, editor, admin.">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>admin</Badge>
          <Badge variant="secondary">editor</Badge>
          <Badge variant="outline">viewer</Badge>
          <Badge variant="destructive">отключён</Badge>
        </div>
      </Section>

      <Section title="Карточки-метрики" note="Тот же приём, что на /expenses.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <CardDescription>Всего</CardDescription>
              <CardTitle className="text-lg">34 930,00 ₽</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Подписки · 7%</CardDescription>
              <CardTitle className="text-lg">2 490,00 ₽</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Техника · 92%</CardDescription>
              <CardTitle className="text-lg">31 990,00 ₽</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Логистика · 1%</CardDescription>
              <CardTitle className="text-lg">450,00 ₽</CardTitle>
            </CardHeader>
          </Card>
        </div>
      </Section>

      <Section title="Таблица" note="С данными и пустая — оба состояния.">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Дата</TableHead>
              <TableHead>Назначение</TableHead>
              <TableHead className="text-right">Сумма</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROWS.map((r) => (
              <TableRow key={r.title}>
                <TableCell>{r.date}</TableCell>
                <TableCell>{r.title}</TableCell>
                <TableCell className="text-right">{r.sum}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <Card size="sm">
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Пока ничего не добавлено — заполни форму выше.
            </p>
          </CardContent>
        </Card>
      </Section>
    </div>
  )
}
