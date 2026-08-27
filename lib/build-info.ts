import { readFileSync } from "node:fs"

export interface BuildInfo {
  commit: string
  builtAt: string | null
}

/**
 * Сведения о сборке. Файла нет при `next dev` — это нормально, локально
 * показывать нечего.
 */
export function readBuildInfo(): BuildInfo {
  try {
    const raw = readFileSync("var/build-info.json", "utf8")
    const parsed = JSON.parse(raw) as Partial<BuildInfo>
    return {
      commit: parsed.commit ?? "unknown",
      builtAt: parsed.builtAt ?? null,
    }
  } catch {
    return { commit: "dev", builtAt: null }
  }
}
