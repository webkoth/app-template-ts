# Как улучшить сам шаблон

Для работы над собственным приложением используйте [памятку](ONBOARDING.md).
Для изменения шаблона создайте отдельную ветку от актуальной main.
Сохраните пустыми ответы в CHECKLIST.md. Обновляйте его список возможностей,
если изменился сам шаблон. Правила для агентов находятся в [AGENTS.md](AGENTS.md).

Страницы находятся в `app`, компоненты в `components`, вычисления в `lib/domain`.
Перед браузерными тестами отдельная база получает миграции.
Если порт 3000 занят, укажите, например, `E2E_PORT=3100 npm run test:e2e`.

## Проверки

Подготовьте [локальную копию](QUICKSTART.md). Остановите локальный запуск.
Проверьте, что DATABASE_URL_E2E указывает на отдельную базу без рабочих данных.
Браузерные тесты записывают в неё тестовые данные.

```bash
node scripts/verify-agents.mjs
npm run format
npm run format:check
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

Проверьте, что пример из README повторяется из чистой копии. Если экран
изменился, обновите снимки в docs/images. Проверьте список файлов перед
отправкой. Исключите .env, пользовательские загрузки, ключи и отчёты тестов.

В предложении изменений опишите задачу, способ проверки и результат.
Сопровождающие используют [порядок слияния](docs/workflows/ship.md).
В исходном шаблоне GitHub выполняет проверки и пропускает серверные задания.

## Как агент выбирает действия

Единственная команда проекта описана в [инструкции первого запуска](docs/commands/onboarding.md).
Пять внутренних процедур находятся в `docs/workflows/`. Правила выбора и пути к шести навыкам перечислены в [AGENTS.md](AGENTS.md). Проверка `node scripts/verify-agents.mjs` защищает от случайного появления дополнительных команд.

Навыки адаптированы по [Superpowers 7.1.0](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195/skills) ([MIT](.claude/skills/LICENSE-superpowers)) и [shadcn/ui](https://github.com/shadcn-ui/ui/tree/b19754fa65a9b47d361d1c4c3d4167505fdaf41c/skills/shadcn) ([MIT](.claude/skills/shadcn/LICENSE)).
