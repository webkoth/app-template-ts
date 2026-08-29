import { FormsShowcase } from "./showcase-forms"
import { DataShowcase } from "./showcase-data"
import { FeedbackShowcase } from "./showcase-feedback"
import { NavigationShowcase } from "./showcase-navigation"
import { ChartsShowcase } from "./showcase-charts"

/**
 * Витрина: те же элементы, из которых собраны /expenses и /users, плюс
 * компоненты, ещё нигде в приложении не занятые, — установлены заранее, под
 * будущие экраны. Расхождение с настоящими экранами здесь опаснее, чем
 * кажется: агент, строящий первую фичу «как на витрине», повторит не то, а
 * владелец выбирает тему по виду, которого в его приложении не будет.
 * Поэтому состояния, повторяющие настоящие экраны (таблица, ошибка формы),
 * сверены буквально с app/expenses/page.tsx и expense-form.tsx: пустая
 * таблица — строка с colSpan внутри тела таблицы, а не отдельная карточка;
 * ошибка валидации — текст рядом с полями, а не aria-invalid.
 *
 * Секций много, поэтому они сгруппированы по смыслу и разнесены по файлам
 * этого каталога (ввод и формы, отображение данных, обратная связь,
 * навигация, графики) — этот файл их только собирает, локальные Section и
 * Group общие для всех групп лежат в showcase-section.tsx.
 */
export function Showcase() {
  return (
    <div className="flex flex-col gap-16">
      <FormsShowcase />
      <DataShowcase />
      <FeedbackShowcase />
      <NavigationShowcase />
      <ChartsShowcase />
    </div>
  )
}
