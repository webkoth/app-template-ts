import { execSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"

// Запускается в prebuild. Пишет то, что известно только в момент сборки:
// какой коммит собран и когда. В рантайме к git не обращаемся — на сервере
// сборка и запуск разнесены, и git там может быть недоступен процессу.

function shortSha() {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim()
  } catch {
    return "unknown"
  }
}

mkdirSync("var", { recursive: true })
writeFileSync(
  "var/build-info.json",
  JSON.stringify({ commit: shortSha(), builtAt: new Date().toISOString() }, null, 2)
)
console.log("build-info: записан var/build-info.json")
