"use client"

import { useActionState } from "react"
import { createUser } from "./actions"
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
import { ROLES } from "@/lib/domain/roles"
import type { FormState } from "@/lib/form"

export function UserForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    createUser,
    null
  )
  return (
    <form
      action={action}
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="login">Логин</Label>
        <Input
          key={state?.values?.login ?? ""}
          id="login"
          name="login"
          defaultValue={state?.values?.login ?? ""}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Имя</Label>
        <Input
          key={state?.values?.name ?? ""}
          id="name"
          name="name"
          defaultValue={state?.values?.name ?? ""}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="role">Роль</Label>
        {/*
          Примитив реестра, а не нативный <select>: правило проекта запрещает
          самописные аналоги того, что есть в shadcn. Base UI отдаёт значение
          в FormData через проп name на Root — обходных путей не нужно.
        */}
        <Select name="role" defaultValue="viewer">
          <SelectTrigger id="role" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Пароль</Label>
        <Input id="password" name="password" type="password" />
      </div>
      <Button type="submit" disabled={pending}>
        Создать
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
