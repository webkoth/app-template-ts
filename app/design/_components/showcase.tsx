import {
  Card,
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
import { ShowcaseCategorySelect } from "./showcase-category-select"

/**
 * Витрина: те же элементы, из которых собраны /expenses и /users. Смысл в
 * том, чтобы человек увидел не палитру, а рабочие состояния — включая
 * ошибку валидации и пустую таблицу, которые обычно замечают поздно.
 *
 * Расхождение с настоящими экранами здесь опаснее, чем кажется: агент,
 * строящий первую фичу «как на витрине», повторит не то, а владелец
 * выбирает тему по виду, которого в его приложении не будет. Поэтому
 * состояния сверены буквально с app/expenses/page.tsx и expense-form.tsx:
 * пустая таблица — строка с colSpan внутри тела таблицы, а не отдельная
 * карточка; ошибка валидации — текст рядом с полями, а не aria-invalid,
 * которого настоящие формы проекта не ставят никогда.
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
  {
    date: "28.08.2026",
    title: "Подписка на трекер",
    category: "Софт",
    sum: "2 490,00 ₽",
  },
  {
    date: "21.08.2026",
    title: "Монитор",
    category: "Оборудование",
    sum: "31 990,00 ₽",
  },
  {
    date: "14.08.2026",
    title: "Курьерская доставка",
    category: "Командировки",
    sum: "450,00 ₽",
  },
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
            <Label htmlFor="showcase-category">Категория</Label>
            <ShowcaseCategorySelect />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="showcase-amount">Сумма</Label>
            <Input id="showcase-amount" defaultValue="двенадцать" />
          </div>
          <Button>Сохранить</Button>
          <p role="alert" className="text-sm text-destructive">
            Сумма не похожа на число
          </p>
        </div>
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

      <Section
        title="Таблица"
        note="Оба состояния раздела — с данными и пустое, — колонки как в /expenses."
      >
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">С данными</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дата</TableHead>
                <TableHead>Назначение</TableHead>
                <TableHead>Категория</TableHead>
                <TableHead className="text-right">Сумма</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ROWS.map((r) => (
                <TableRow key={r.title}>
                  <TableCell>{r.date}</TableCell>
                  <TableCell>{r.title}</TableCell>
                  <TableCell>{r.category}</TableCell>
                  <TableCell className="text-right">{r.sum}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">Пустая</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дата</TableHead>
                <TableHead>Назначение</TableHead>
                <TableHead>Категория</TableHead>
                <TableHead className="text-right">Сумма</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  Пока ничего не добавлено — заполни форму выше.
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Section>
    </div>
  )
}
