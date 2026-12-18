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

const name = version("git config user.name")
const email = version("git config user.email")
add("git-идентичность", name && email ? "OK" : "FAIL", name && email ? "настроена" : "не настроена")

add(".env", existsSync(".env") ? "OK" : "FAIL", existsSync(".env") ? "" : "скопируй из .env.example")

if (existsSync(".env")) {
  const env = readFileSync(".env", "utf8")
  const secret = /^APP_AUTH_SECRET="?(.*?)"?$/m.exec(env)?.[1] ?? ""
  add("APP_AUTH_SECRET", secret.length >= 32 ? "OK" : "FAIL", secret.length >= 32 ? "" : "нужна строка не короче 32 символов")
}

const remote = version("git remote get-url origin")
const isTemplate = /(?:^|[/:])webkoth\/app-template-ts(?:\.git)?\/?$/i.test(remote ?? "")
add(
  "origin отвязан от шаблона",
  remote === null ? "WARN" : isTemplate ? "FAIL" : "OK",
  remote ?? "origin не задан"
)

// Три состояния, а не два. Проверка держится на том, что git grep выходит
// с ненулевым кодом, когда совпадений нет, — но с тем же ненулевым кодом он
// выходит, если git недоступен или команда упала. Без различения «не
// проверено» выглядело бы как «проверено и чисто» — а это самая
// ответственная строка таблицы: она подтверждает, что шаблон переименован.
// Соврав здесь, проверка оставит приложение с чужим именем базы и процесса.
// Исключено то, что об этих именах *говорит*, а не использует их: сам этот
// скрипт (содержит строку поиска), CHECKLIST.md (называет плейсхолдеры в
// пункте «После установки»), docs/server-setup.md (приводит их как
// примеры в таблице переименования) и вся docs/superpowers — план и спека
// сборки шаблона. Без исключений проверка находила бы их вечно, строка
// «переименование» никогда не становилась бы OK — и шаг K команды
// установки, требующий «всё должно быть OK», оказался бы невыполнимым.
//
// package-lock.json исключён по другой причине: руками его не правят, имя
// туда подтягивает сам npm install. Но проверка запускается и до install,
// и тогда файл давал бы замечание, которого нет ни в одной таблице.
const renamed = git
  ? version(
      "git grep -l apptemplate -- . ':!docs/superpowers'" +
        " ':!scripts/onboarding-check.mjs' ':!CHECKLIST.md'" +
        " ':!docs/server-setup.md' ':!package-lock.json'"
    )
  : null
// Заголовок README ищется отдельно и точным шаблоном. Общий поиск его не
// видит: там дефисная форма, а не идентификатор. Добавить «app-template» в
// общий шаблон нельзя — тогда вечно находились бы ссылки вида
// «git clone …/webkoth/app-template», которые трогать как раз нельзя, и
// проверка снова стала бы невыполнимой. Заголовок отличается от ссылок
// началом строки, и этого достаточно.
const heading = git ? version('git grep -l "^# Своё веб-приложение на TypeScript с помощью ИИ" -- README.md') : null
const leftovers = renamed || heading

add(
  "переименование",
  !git ? "WARN" : leftovers ? "WARN" : "OK",
  !git
    ? "не проверено: git недоступен"
    : renamed
      ? "остались шаблонные идентификаторы"
      : heading
        ? "заголовок README остался шаблонным"
        : ""
)

const bootstrap = existsSync("AGENTS.md") && readFileSync("AGENTS.md", "utf8").includes("BOOTSTRAP_ONLY_START")
add("Bootstrap-блоки удалены", bootstrap ? "WARN" : "OK", bootstrap ? "удали в конце установки" : "")

const width = Math.max(...rows.map((r) => r.name.length))
console.log("")
for (const r of rows) {
  console.log(`${r.state.padEnd(5)} ${r.name.padEnd(width)}  ${r.note}`)
}
console.log("")
// Итог не должен противоречить таблице. «Всё готово» при трёх WARN выше —
// это разрешение остановиться там, где останавливаться рано: после
// настоящей установки замечаний быть не должно, все три гаснут. FAIL
// блокирует, WARN — нет, но молчать о нём в сводке нельзя.
const failed = rows.filter((r) => r.state === "FAIL").length
const warned = rows.filter((r) => r.state === "WARN").length
console.log(
  failed
    ? `Не готово: ${failed}`
    : warned
      ? `Готово, но есть замечания: ${warned} — посмотри строки WARN`
      : "Всё готово"
)
process.exitCode = failed ? 1 : 0
