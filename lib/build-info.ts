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
 * Путь параметром, чтобы тесты не трогали настоящий файл: тест, который
 * подменяет и восстанавливает глобальное состояние, однажды столкнётся с
 * параллельным прогоном или упадёт, не прибрав за собой.
 */
export function readBuildInfo(path: string = BUILD_INFO_PATH): BuildInfo {
  try {
    const raw = readFileSync(path, "utf8")
    const parsed = JSON.parse(raw) as Partial<BuildInfo>
    return {
      commit: parsed.commit ?? "unknown",
      builtAt: parsed.builtAt ?? null,
    }
  } catch {
    return { commit: "dev", builtAt: null }
  }
}
