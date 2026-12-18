import { readFileSync } from "node:fs"

export interface BuildInfo {
  commit: string
  builtAt: string | null
}

/** Куда `scripts/build-info.mjs` кладёт сведения перед сборкой. */
export const BUILD_INFO_PATH = "var/build-info.json"

/**
 * Сведения о сборке. Файла нет при `next dev` — это нормально, локально
 * показывать нечего.
 *
 * Чтение передаём функцией, чтобы тесты не трогали настоящий файл: тест, который
 * подменяет и восстанавливает глобальное состояние, однажды столкнётся с
 * параллельным прогоном или упадёт, не прибрав за собой.
 */
export function readBuildInfo(
  read: () => string = () => readFileSync(BUILD_INFO_PATH, "utf8")
): BuildInfo {
  try {
    const raw = read()
    const parsed = JSON.parse(raw) as Partial<BuildInfo>
    return {
      commit: parsed.commit ?? "unknown",
      builtAt: parsed.builtAt ?? null,
    }
  } catch {
    return { commit: "dev", builtAt: null }
  }
}
