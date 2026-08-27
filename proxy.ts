import { NextResponse, type NextRequest } from "next/server"
import { env } from "@/lib/env"
import { AUTH_COOKIE, verifySessionToken } from "@/lib/auth/token"

// Быстрый гейт: только подпись и срок куки, без БД. Блокировку, роль и отзыв
// сессии проверяет слой страниц через requireUser.
//
// Обратной проверки «залогиненного не пускать на /login» здесь нет намеренно:
// подпись живёт и у отозванной сессии, и гейт отправлял бы её на «/», откуда
// страница гнала бы обратно — петля редиректов.
export function proxy(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value
  const valid = verifySessionToken(token, env.APP_AUTH_SECRET) !== null
  const isLogin = request.nextUrl.pathname === "/login"
  if (!valid && !isLogin) {
    return NextResponse.redirect(new URL("/login", request.url))
  }
  return NextResponse.next()
}

export const config = {
  // Всё, кроме служебного (_next) и статики с известным расширением.
  //
  // Расширения перечислены явно, а не «любой путь с точкой». Общее правило
  // выводило бы из-под гейта каждый маршрут, где точка попала в сегмент —
  // дробный идентификатор, версия, слаг с точкой, — и такой маршрут остался
  // бы защищён только тем, что страница не забыла позвать requireUser.
  matcher: [
    "/((?!_next|.*\\.(?:ico|png|jpg|jpeg|gif|svg|webp|css|js|map|txt|woff2?)$).*)",
  ],
}
