import Link from "next/link"
import { env } from "@/lib/env"
import type { SessionUser } from "@/lib/auth/session"

/**
 * Предупреждение о входе под учётной записью из переменных окружения.
 *
 * Пара по умолчанию — admin / admin, и она известна каждому, у кого есть
 * шаблон. Пока под ней работают, контур открыт любому, кто знает адрес:
 * ограничение попыток входа тут не помогает, пароль-то верный.
 *
 * Показывается на первом экране после входа и исчезает само, когда человек
 * перестаёт входить под этой учёткой. Место выбрано намеренно: в
 * документации это уже написано трижды, но читают её не тогда, когда
 * заходят в приложение.
 *
 * Живёт в components/, а не в app/_landing/: витрину удалят вместе с
 * первой настоящей фичей, а это предупреждение обязано пережить удаление.
 */
export function BootstrapWarning({ user }: { user: SessionUser }) {
  if (user.login !== env.APP_BOOTSTRAP_LOGIN) return null

  return (
    <div
      data-testid="bootstrap-warning"
      className="rounded-md border border-warning bg-warning/10 px-4 py-3 text-warning"
    >
      <div className="font-medium">Учётная запись по умолчанию</div>
      <p className="mt-1 text-sm">
        Вход выполнен парой из переменных окружения. Она одинакова у всех, у
        кого есть этот шаблон, поэтому на боевом контуре её оставлять нельзя.
      </p>
      {/*
        Написано «заведи свою и отключи эту», а не «смени пароль»: смены
        пароля в приложении нет, и совет сменить его отправил бы человека
        искать кнопку, которой не существует.
      */}
      <p className="mt-2 text-sm">
        Заведи себе учётную запись в разделе{" "}
        <Link href="/users" className="underline underline-offset-4">
          Пользователи
        </Link>
        , войди под ней и отключи эту. Затем убери переменные{" "}
        <code className="font-mono">APP_BOOTSTRAP_*</code> из{" "}
        <code className="font-mono">.env</code> контура.
      </p>
    </div>
  )
}
