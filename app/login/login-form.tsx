"use client"

import { useActionState } from "react"
import { login } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FormState } from "@/lib/form"

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    login,
    null
  )
  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="login">Логин</Label>
        {/*
          key привязан к значению: defaultValue применяется только при
          монтировании, и без пересоздания поля Base UI предупреждает о
          смене значения у неконтролируемого контрола, а показанное не
          обновляется. Контролируемое поле здесь было бы дороже: состояние
          ради одного случая — вернуть введённое после отказа.
        */}
        <Input
          key={state?.values?.login ?? ""}
          id="login"
          name="login"
          autoComplete="username"
          autoFocus
          defaultValue={state?.values?.login ?? ""}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Пароль</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
        />
      </div>
      {state?.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Проверяю…" : "Войти"}
      </Button>
    </form>
  )
}
