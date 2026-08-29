"use client"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CATEGORIES } from "@/lib/domain/expenses"

/**
 * Select — клиентский компонент Base UI (components/ui/select.tsx начинается
 * с "use client"). Вынесен в свой файл, чтобы витрина (showcase.tsx)
 * оставалась server component: ей самой клиентский код не нужен, она просто
 * рендерит статичную разметку из готовых данных.
 */
export function ShowcaseCategorySelect() {
  return (
    <Select defaultValue={CATEGORIES[0]}>
      <SelectTrigger id="showcase-category" className="w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {CATEGORIES.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
