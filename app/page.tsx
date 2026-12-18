import Link from "next/link"
import { headers } from "next/headers"
import { requireUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { EnvBadge } from "@/components/env-badge"
import { BootstrapWarning } from "@/components/bootstrap-warning"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

/**
 * Стартовая страница шаблона: что это, как начать и как всё выглядит.
 *
 * Текст ниже — обычный текст, а не чтение файлов с диска: это страница
 * конкретного приложения, и правит её владелец. Правила и команды живут на
 * /docs и читаются оттуда.
 *
 * Страница переписывается под первую настоящую фичу — строка в
 * CHECKLIST.md об этом напоминает. Удалить её саму нельзя: это несущий
 * маршрут, на него ведут вход после логина (app/login/actions.ts) и
 * requireRole при нехватке прав (lib/auth/session.ts), и на него смотрит
 * каждый e2e. Витрина и выбор темы уходят вместе со старым содержимым,
 * lib/design при этом остаётся: npm run theme работает и без витрины.
 */
const STEPS = [
  {
    title: "1. Проверьте пример",
    body: "Откройте «Расходы». Добавьте доставку за 350 ₽ и обновите страницу. Итог должен вырасти на 350 ₽, запись должна остаться одна.",
  },
  {
    title: "2. Опишите свою задачу",
    body: "Откройте папку проекта в ИИ-агенте и расскажите, кто будет пользоваться приложением. Например, менеджеру нужен список заявок, которые ещё ждут ответа.",
  },
  {
    title: "3. Задайте проверку",
    body: "Как вы поймёте, что всё работает? Если поступило пять заявок и две закрыли, в списке ожидающих должны остаться три. Попросите агента показать проверку.",
  },
]

export default async function HomePage() {
  const user = await requireUser()
  const host = (await headers()).get("host") ?? "localhost:3000"

  return (
    <PageMain className="flex flex-col gap-12">
      <EnvBadge url={host} />
      <BootstrapWarning user={user} />

      <section className="flex flex-col gap-4">
        <h1>Ваше первое приложение</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Вход, роли и журнал изменений уже работают. На примере расходов можно
          проверить, как запись из формы попадает в общий итог.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/expenses"
            data-testid="hero-primary-link"
            className={buttonVariants()}
          >
            Открыть расходы
          </Link>
          <Link
            href="/docs"
            data-testid="hero-docs-link"
            className={buttonVariants({ variant: "outline" })}
          >
            Правила и команды
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 data-testid="steps-heading" className="text-lg font-medium">
          Как начать
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <Card key={s.title}>
              <CardHeader>
                <CardTitle>{s.title}</CardTitle>
                <CardDescription>{s.body}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-medium">Из чего собирается интерфейс</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Все компоненты, графики и пять готовых тем — на отдельной странице.
            Там же примеряется оформление: витрина живая, и в ней видно, как
            будут выглядеть будущие экраны этого приложения.
          </p>
        </div>
        <div>
          <Link
            href="/design"
            data-testid="design-link"
            className={buttonVariants({ variant: "outline" })}
          >
            Открыть страницу дизайна
          </Link>
        </div>
      </section>

      <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
        {/*
          Коммит уже показан в плашке сверху (EnvBadge сама зовёт
          readBuildInfo) — здесь его не дублируем, чтобы на страницу не
          приходилось два синхронных чтения файла сборки за один запрос.
        */}
        <Link
          href="/docs"
          data-testid="footer-docs-link"
          className="hover:text-foreground"
        >
          Правила и команды
        </Link>
      </footer>
    </PageMain>
  )
}
