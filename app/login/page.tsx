import { redirect } from "next/navigation"
import { getSessionUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { LoginForm } from "./login-form"

export default async function LoginPage() {
  // Проверка живёт здесь, а не в гейте: здесь есть база, и отозванная
  // сессия не создаёт петлю редиректов.
  if (await getSessionUser()) redirect("/")

  return (
    <PageMain className="flex min-h-svh flex-col items-center justify-center">
      <h1 className="mb-6 text-xl font-medium">Вход</h1>
      <LoginForm />
    </PageMain>
  )
}
