import { redirect, unstable_rethrow } from "next/navigation"
import { getSessionUser } from "@/lib/auth/session"
import { PageMain } from "@/components/page-main"
import { LoginForm } from "./login-form"

export default async function LoginPage() {
  // Проверка живёт здесь, а не в гейте: здесь есть база, и отозванная
  // сессия не создаёт петлю редиректов.
  //
  // Сбой чтения сессии здесь не громкий — в отличие от остальных страниц.
  // Это единственная страница, которая обязана открыться, когда сломано
  // всё остальное: проверка нужна лишь чтобы увести уже вошедшего, и если
  // ответа нет, показать форму безопаснее, чем отдать 500 без объяснений.
  // Войти при упавшей базе всё равно нельзя — но человек увидит внятную
  // ошибку в форме, а не пустой экран.
  let signedIn = false
  try {
    signedIn = (await getSessionUser()) !== null
  } catch (e) {
    unstable_rethrow(e)
    console.error("login: сессию прочитать не удалось", e)
  }
  if (signedIn) redirect("/")

  return (
    <PageMain className="flex min-h-svh flex-col items-center justify-center">
      <h1 className="mb-6 text-xl font-medium">Вход</h1>
      <LoginForm />
    </PageMain>
  )
}
