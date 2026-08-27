"use client"

import { useActionState } from "react"
import { changeRole } from "./actions"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ROLES } from "@/lib/domain/roles"
import type { FormState } from "@/lib/form"

export function RoleCell({ id, role }: { id: string; role: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    changeRole,
    null
  )
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <Select name="role" defaultValue={role}>
        <SelectTrigger className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLES.map((r) => (
            <SelectItem key={r} value={r}>
              {r}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        Сохранить
      </Button>
      {state?.error ? (
        <span role="alert" className="text-sm text-destructive">
          {state.error}
        </span>
      ) : null}
    </form>
  )
}
