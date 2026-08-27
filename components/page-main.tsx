import { cn } from "@/lib/utils"

/**
 * Ширина основного содержимого страницы задаётся здесь и только здесь.
 * Свой <main> в разделах не заводится: иначе ширина разъедется по страницам,
 * и выравнивать её придётся вручную на каждой.
 */
export function PageMain({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <main className={cn("mx-auto w-full max-w-6xl px-4 py-8", className)}>
      {children}
    </main>
  )
}
