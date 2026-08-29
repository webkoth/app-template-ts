import { readFileSync, readdirSync } from "node:fs"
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

function readCommands(): { name: string; body: string }[] {
  try {
    return readdirSync("docs/commands")
      .filter((f) => f.endsWith(".md"))
      .sort()
      .map((f) => ({
        name: `/${f.replace(/\.md$/, "")}`,
        body: readFileSync(`docs/commands/${f}`, "utf8"),
      }))
  } catch {
    return []
  }
}

export default async function DocsPage() {
  await requireUser()
  const commands = readCommands()

  return (
    <PageMain className="flex flex-col gap-8">
      <div>
        <h1>Правила и команды</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ровно те файлы, которые читает агент перед каждой правкой. Страница
          показывает их с диска, поэтому разойтись с настоящими они не могут.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-medium">Что умеет это приложение</h2>
        <MarkdownView source={readOrNote("CHECKLIST.md")} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Как здесь работают</h2>
        <MarkdownView source={readOrNote("AGENTS.md")} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Команды</h2>
        {commands.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Каталог docs/commands не найден.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {commands.map((c) => (
              <div key={c.name}>
                <div className="mb-2 font-mono text-sm">{c.name}</div>
                <MarkdownView source={c.body} />
              </div>
            ))}
          </div>
        )}
      </section>
    </PageMain>
  )
}
