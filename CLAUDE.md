# apptemplate

**Правила проекта — в `AGENTS.md`. Прочитай его целиком перед любой работой.**

Это указатель, а не копия: копии расходятся, и через полгода никто не знает,
какая настоящая.

## Что есть только в Claude Code

- **Скиллы** в `.claude/skills/`: `brainstorming` (вход в любую новую
  функциональность), `writing-plans`, `executing-plans`,
  `test-driven-development`, `systematic-debugging`, `shadcn`.
- **Слэш-команды** в `.claude/commands/` — обёртки над `docs/commands/`.
- **MCP-сервер `shadcn`** (`.mcp.json`), статус — через `/mcp`. Если MCP
  недоступен, работают команды CLI: `npx shadcn@latest docs <component>`.

## Bootstrap-Only Instructions

<!-- BOOTSTRAP_ONLY_START -->
Свежая установка из шаблона: начни с `/onboarding`. Порядок — в
`docs/commands/onboarding.md`, вопросы записываются в `CHECKLIST.md`.
В конце установки удали этот блок и парный ему в `AGENTS.md`.

Правишь сам шаблон, а не устанавливаешь его? Оговорка про это — в том же
блоке `AGENTS.md`: контура и живых людей у шаблона нет.
<!-- BOOTSTRAP_ONLY_END -->
