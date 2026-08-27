"use client"

import { Button } from "@/components/ui/button"
import { PageMain } from "@/components/page-main"

// Неожиданные сбои. Ожидаемые ошибки сюда не попадают: их возвращают
// server actions через FormState, и показывает форма.
export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  unstable_retry: () => void
}) {
  return (
    <PageMain>
      <h1 className="text-xl font-medium">Что-то пошло не так</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Сбой в приложении. Если повторная попытка не помогает, покажи этот код
        специалисту: {error.digest ?? "без кода"}
      </p>
      <Button className="mt-4" onClick={() => unstable_retry()}>
        Повторить
      </Button>
    </PageMain>
  )
}
