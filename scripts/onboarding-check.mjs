import { execSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"

// Итоговая таблица установки: что готово, что нет. WARN — это «можно
// продолжать», FAIL — «дальше не поедет».

const rows = []
const add = (name, state, note = "") => rows.push({ name, state, note })

function version(cmd) {
  try {
    return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()
  } catch {
    return null
  }
}

const node = version("node --version")
add("Node.js 26+", node && Number(node.slice(1).split(".")[0]) >= 26 ? "OK" : "FAIL", node ?? "не найден")

const git = version("git --version")
add("git", git ? "OK" : "FAIL", git ?? "не найден")

const psql = version("psql --version")
add("PostgreSQL 18", psql?.includes(" 18") ? "OK" : "WARN", psql ?? "не найден")

const gh = version("gh --version")
add("GitHub CLI", gh ? "OK" : "FAIL", gh?.split("\n")[0] ?? "не найден")

add("gh авторизован", version("gh auth status") ? "OK" : "WARN", "нужен для секретов и ключа деплоя")

const name = version("git config --global user.name")
const email = version("git config --global user.email")
add("git-идентичность", name && email ? "OK" : "FAIL", name && email ? `${name} <${email}>` : "не настроена")

add(".env", existsSync(".env") ? "OK" : "FAIL", existsSync(".env") ? "" : "скопируй из .env.example")

if (existsSync(".env")) {
  const env = readFileSync(".env", "utf8")
  const secret = /^APP_AUTH_SECRET="?(.*?)"?$/m.exec(env)?.[1] ?? ""
  add("APP_AUTH_SECRET", secret.length >= 32 ? "OK" : "FAIL", secret.length >= 32 ? "" : "нужна строка не короче 32 символов")
}

const remote = version("git remote get-url origin")
const isTemplate = remote?.includes("app-template") ?? false
add(
  "origin отвязан от шаблона",
  remote === null ? "WARN" : isTemplate ? "FAIL" : "OK",
  remote ?? "origin не задан"
)

const renamed = version("git grep -l apptemplate -- . ':!docs/superpowers'")
add("переименование", renamed ? "WARN" : "OK", renamed ? "остались шаблонные идентификаторы" : "")

const bootstrap = existsSync("AGENTS.md") && readFileSync("AGENTS.md", "utf8").includes("BOOTSTRAP_ONLY_START")
add("Bootstrap-блоки удалены", bootstrap ? "WARN" : "OK", bootstrap ? "удали в конце установки" : "")

const width = Math.max(...rows.map((r) => r.name.length))
console.log("")
for (const r of rows) {
  console.log(`${r.state.padEnd(5)} ${r.name.padEnd(width)}  ${r.note}`)
}
console.log("")
const failed = rows.filter((r) => r.state === "FAIL").length
console.log(failed ? `Не готово: ${failed}` : "Всё готово")
process.exitCode = failed ? 1 : 0
