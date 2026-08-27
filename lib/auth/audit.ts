import { prisma } from "@/lib/db"

/**
 * Запись в журнал аудита. Сбой аудита не роняет основное действие, но
 * попадает в серверный лог: потерять запись в журнале лучше, чем
 * отменить уже выполненную мутацию.
 *
 * Секреты, пароли и токены в detail не пишутся никогда.
 */
export async function writeAudit(
  actor: string,
  action: string,
  entity: string,
  entityId: string,
  detail = ""
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: { actor, action, entity, entityId, detail },
    })
  } catch (e) {
    console.error("audit: запись не удалась", e)
  }
}
