"use client"

import { useActionState } from "react"
import { changeStatus } from "./actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { FormState } from "@/lib/form"

export function StatusCell({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    changeStatus,
    null
  )
  const active = status === "active"
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input
        type="hidden"
        name="status"
        value={active ? "disabled" : "active"}
      />
      <Badge variant={active ? "secondary" : "outline"}>
        {active ? "активна" : "отключена"}
      </Badge>
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        {active ? "Отключить" : "Вернуть доступ"}
      </Button>
      {state?.error ? (
        <span role="alert" className="text-sm text-destructive">
          {state.error}
        </span>
      ) : null}
    </form>
  )
}
