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
Для новой копии начни с README.md. Первая команда /onboarding ведёт
по docs/commands/onboarding.md и запускает приложение на компьютере.
Для простой демонстрации не нужна анкета. Перед своей доработкой запиши
согласованные требования в CHECKLIST.md. До публикации оставь эти блоки
в обоих файлах. Установка на сервер выполняется отдельно по DEPLOYMENT.md.
<!-- BOOTSTRAP_ONLY_END -->
