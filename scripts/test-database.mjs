// И миграции, и Playwright должны отказаться до первой записи.
// Разные пароли и параметры подключения ещё не означают разные базы.
function databaseId(raw) {
  const url = new URL(raw)
  if (!["postgresql:", "postgres:"].includes(url.protocol) || !url.hostname || url.pathname.length < 2) {
    throw new Error("Укажите адрес PostgreSQL с явным именем базы")
  }
  const host = url.hostname.toLowerCase()
  const server = ["localhost", "127.0.0.1", "[::1]"].includes(host) ? "localhost" : host
  return [server, url.port || "5432", decodeURIComponent(url.pathname)].join("/")
}

export function checkTestDatabase(main, test) {
  if (main && test && databaseId(main) === databaseId(test)) {
    throw new Error("DATABASE_URL_E2E указывает на основную базу. Выберите отдельную базу для тестов.")
  }
}
