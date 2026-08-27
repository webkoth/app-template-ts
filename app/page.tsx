import { readFileSync, readdirSync } from "node:fs"
import { headers } from "next/headers"
import { requireUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { EnvBadge } from "@/components/env-badge"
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

export default async function HomePage() {
  await requireUser()
  const host = (await headers()).get("host") ?? "localhost:3000"
  const commands = readCommands()

  return (
    <PageMain className="flex flex-col gap-8">
      <EnvBadge url={host} />

      <section>
        <h2 className="mb-3 text-lg font-medium">Что умеет это приложение</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Список возможностей ведётся в CHECKLIST.md. Чего в нём нет — того в
          приложении нет, и строить это без решения владельца не нужно.
        </p>
        <MarkdownView source={readOrNote("CHECKLIST.md")} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Как здесь работают</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Ровно тот текст, который читает агент перед каждой правкой.
        </p>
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
