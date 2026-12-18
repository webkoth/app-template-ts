import { readFileSync } from "node:fs"
import { requireUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { MarkdownView } from "@/components/markdown-view"

function readOrNote(path: string): string {
  try {
    return readFileSync(path, "utf8")
  } catch {
    return `Файл ${path} не найден.`
  }
}

export default async function DocsPage() {
  await requireUser()

  return (
    <PageMain className="flex flex-col gap-8">
      <section>
        <h1 className="mb-3">Работа с ИИ</h1>
        <MarkdownView source={readOrNote("COMMANDS.md")} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Что умеет это приложение</h2>
        <MarkdownView source={readOrNote("CHECKLIST.md")} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Как здесь работают</h2>
        <MarkdownView source={readOrNote("AGENTS.md")} />
      </section>
    </PageMain>
  )
}
