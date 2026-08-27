/** Роли по возрастанию прав. Порядок значим: по нему сравниваются права. */
export const ROLES = ["viewer", "editor", "admin"] as const

export type RoleName = (typeof ROLES)[number]
