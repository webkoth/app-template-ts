"use client"

import { useActionState } from "react"
import { createExpense } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CATEGORIES } from "@/lib/domain/expenses"
import type { FormState } from "@/lib/form"

export function ExpenseForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    createExpense,
    null
  )
  return (
    <form
      action={action}
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="date">Дата</Label>
        <Input
          key={state?.values?.date || today}
          id="date"
          name="date"
          type="date"
          defaultValue={state?.values?.date || today}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Назначение</Label>
        <Input
          key={state?.values?.title ?? ""}
          id="title"
          name="title"
          defaultValue={state?.values?.title ?? ""}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="category">Категория</Label>
        <Select
          key={state?.values?.category || CATEGORIES[0]}
          name="category"
          defaultValue={state?.values?.category || CATEGORIES[0]}
        >
          <SelectTrigger id="category" className="w-48">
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
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="amount">Сумма</Label>
        <Input
          key={state?.values?.amount ?? ""}
          id="amount"
          name="amount"
          inputMode="decimal"
          placeholder="1 234,56"
          defaultValue={state?.values?.amount ?? ""}
        />
      </div>
      <Button type="submit" disabled={pending}>
        Добавить
      </Button>
      {state?.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p className="text-sm text-muted-foreground">{state.success}</p>
      ) : null}
    </form>
  )
}
