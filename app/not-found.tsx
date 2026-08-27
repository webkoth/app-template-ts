import Link from "next/link"
import { PageMain } from "@/components/page-main"

export default function NotFound() {
  return (
    <PageMain>
      <h1 className="text-xl font-medium">Страница не найдена</h1>
      <Link href="/" className="mt-2 inline-block text-sm underline">
        На главную
      </Link>
    </PageMain>
  )
}
