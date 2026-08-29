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
import { Showcase } from "./_landing/showcase"
import { ThemePicker } from "./_landing/theme-picker"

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
    title: "Скажи «хочу сделать…»",
    body: "Запустится проектирование: сначала письменный дизайн и согласие, потом код. На боевом контуре это дешевле, чем непродуманная правка.",
  },
  {
    title: "Доставка — командой /ship",
    body: "Ветка, проверки, merge в main, деплой. Процесс уже описан; обход шагов ломает ровно те проверки, что стоят между правкой и людьми.",
  },
  {
    title: "Сломалось — /rollback",
    body: "Экран или расчёт возвращает предыдущая доставка за минуты. Состояние контура покажет /status, что происходит сейчас — /logs.",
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
        <h1>Внутреннее приложение на этом шаблоне</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Стек, авторизация, роли, журнал аудита, резервные копии и боевой
          контур — уже на месте. Дальше это приложение развивают доменные
          специалисты через ИИ-агента: разработчика в проекте нет, последнее
          слово по любому изменению за владельцем.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/expenses"
            data-testid="hero-primary-link"
            className={buttonVariants()}
          >
            Посмотреть образцовый раздел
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
          <p className="text-sm text-muted-foreground">
            Те же элементы, из которых собраны разделы приложения. Новые экраны
            выглядят так же — это не отдельная витринная вёрстка.
          </p>
        </div>
        <Showcase />
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-medium">Оформление</h2>
          <p className="text-sm text-muted-foreground">
            Пять готовых тем. Примерка идёт живьём и ничего не сохраняет;
            выбранная тема вписывается в стили командой и уезжает на контур
            одна.
          </p>
        </div>
        <ThemePicker />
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
