import { env } from "@/lib/env"
import { readBuildInfo } from "@/lib/build-info"
import { formatDateTime } from "@/lib/domain/dates"

/**
 * Плашка «где я нахожусь». Контур один и он боевой: песочницы, где можно
 * ломать бесплатно, в этом проекте нет. Человек должен увидеть это до того,
 * как что-то нажмёт, поэтому на боевом плашка заметная.
 */
export function EnvBadge({ url }: { url: string }) {
  const build = readBuildInfo()
  const production = env.APP_ENV === "production"

  return (
    <div
      data-testid="env-badge"
      data-env={env.APP_ENV}
      className={
        production
          ? "rounded-md border border-destructive bg-destructive/10 px-4 py-3 text-destructive"
          : "rounded-md border border-border bg-muted px-4 py-3 text-muted-foreground"
      }
    >
      <div className="font-medium">
        {production ? "БОЕВОЙ КОНТУР" : "Локальная разработка"}
      </div>
      <div className="mt-1 text-sm">
        {url} · коммит {build.commit}
        {build.builtAt
          ? ` · собрано ${formatDateTime(new Date(build.builtAt))}`
          : ""}
      </div>
      {production ? (
        <div className="mt-1 text-sm">
          Здесь работают живые люди с настоящими данными. Проверять изменения
          негде: они сразу тут.
        </div>
      ) : null}
    </div>
  )
}
