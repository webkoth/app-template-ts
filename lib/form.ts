/**
 * Ответ server action. Ожидаемые ошибки (валидация, отказ по правилу)
 * возвращаются здесь, а не бросаются: форма показывает их через
 * useActionState. Бросать — только для неожиданных сбоев, их ловит
 * app/error.tsx.
 */
export type FormState = { error?: string; success?: string } | null
