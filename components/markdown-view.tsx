// Минимальный показ markdown без библиотеки: заголовки, списки, код и
// таблицы отдаются моноширинным блоком с сохранением переносов.
// Полноценный рендерер — новая зависимость ради страницы, которую читают
// раз в месяц; текст важнее вёрстки.
export function MarkdownView({ source }: { source: string }) {
  return (
    <pre className="overflow-x-auto rounded-md border border-border bg-muted p-4 text-sm leading-relaxed break-words whitespace-pre-wrap">
      {source}
    </pre>
  )
}
