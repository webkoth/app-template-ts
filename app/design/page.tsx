import { requireUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { Showcase } from "./_components/showcase"
import { ThemePicker } from "./_components/theme-picker"

/**
 * Страница дизайна: все установленные компоненты в рабочих состояниях,
 * графики и выбор темы.
 *
 * Живёт отдельно от «/» намеренно. Стартовая отвечает на вопросы «что это»
 * и «как начать» — витрина на ней вытесняла ответы вниз, а сама витрина
 * нужна не каждый день, а когда строят экран или выбирают оформление.
 *
 * Страница удаляется, когда шаблон превращается в настоящее приложение и
 * оформление выбрано. `lib/design/` при этом остаётся: команда
 * `npm run theme` работает и без витрины. Строка в CHECKLIST.md об этом
 * напоминает.
 */
export default async function DesignPage() {
  await requireUser()

  return (
    <PageMain className="flex flex-col gap-12">
      <section className="flex flex-col gap-3">
        <h1>Дизайн приложения</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Те же компоненты, из которых собраны разделы приложения, в рабочих
          состояниях — включая пустые списки, ошибки и загрузку. Новые экраны
          выглядят так же: это не отдельная витринная вёрстка.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-medium">Оформление</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Пять готовых тем. Примерка идёт живьём и ничего не сохраняет:
            обновите страницу — вернётся тема проекта. Выбранная тема
            вписывается в стили командой и уезжает на контур одна.
          </p>
        </div>
        <ThemePicker />
      </section>

      <Showcase />
    </PageMain>
  )
}
