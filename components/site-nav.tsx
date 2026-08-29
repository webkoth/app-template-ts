import Link from "next/link"
import type { SessionUser } from "@/lib/auth/session"
import { logout } from "@/app/login/actions"

const LINKS = [
  { href: "/", label: "Главная", min: "viewer" },
  { href: "/expenses", label: "Расходы", min: "viewer" },
  { href: "/users", label: "Пользователи", min: "admin" },
  { href: "/audit", label: "Журнал", min: "admin" },
  { href: "/design", label: "Дизайн", min: "viewer" },
  // Ссылка нужна именно здесь: единственная ссылка на /docs с лендинга
  // осиротела бы, когда лендинг заменят настоящей главной.
  { href: "/docs", label: "Документы", min: "viewer" },
] as const

export function SiteNav({ user }: { user: SessionUser }) {
  const visible = LINKS.filter(
    (l) => l.min !== "admin" || user.role === "admin"
  )
  return (
    <header className="border-b border-border">
      <nav className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
        {visible.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            {l.label}
          </Link>
        ))}
        <span className="ml-auto text-sm text-muted-foreground">
          {user.name}
        </span>
        {/*
          Выход — server action, а не ссылка. Next предзагружает <Link> при
          наведении: ссылка на выход разлогинивала бы человека от того, что
          он подвёл к ней курсор. GET-форма тоже не годится — браузер
          отбрасывает query-строку из action.
        */}
        <form action={logout}>
          <button
            type="submit"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Выйти
          </button>
        </form>
      </nav>
    </header>
  )
}
