# /onboarding — установка приложения из шаблона

Проведи установку от клонированного шаблона до работающего боевого контура.
Иди по шагам, после каждого блока коротко сообщай статус. Если шаг уже
выполнен — проверь и иди дальше. При ошибке установки разберись сам, не
бросай пользователя с сырой командой.

Говори по-русски. Пользователь — доменный специалист, не разработчик:
объясняй продуктовым языком, техническую глубину добавляй только там, где
без неё не принять решение.

## A. Знакомство

Спроси: имя и фамилию (для авторства коммитов), рабочий email, название
приложения и слаг (латиница в нижнем регистре, цифры и дефис — им будут
названы база, процесс и адрес).

## B. Софт

Нужны: git, Node.js 26, PostgreSQL 18, GitHub CLI (`gh`).

- **Windows (PowerShell):**
  `winget install --silent Git.Git OpenJS.NodeJS GitHub.cli PostgreSQL.PostgreSQL.18`
  После установки PostgreSQL спроси пароль суперпользователя `postgres`,
  который пользователь задал установщику. Перезапусти терминал, проверь
  версии.
- **macOS:** `brew install git node gh postgresql@18 && brew services start postgresql@18`
- **Linux (Ubuntu/Debian):** git и gh из apt (gh — репозиторий
  cli.github.com), Node 26 — NodeSource, PostgreSQL 18 — PGDG.

Затем `gh auth login` (HTTPS, авторизация через браузер) и
`git config --global user.name` / `user.email` из шага A.

## C. Анкета

Заполни `CHECKLIST.md` вопросами из него, по-русски и продуктовым языком.
Разделы «Приложение» и «Первая версия» обязательны до любой работы над
кодом. Состояние установки переведи в `идёт`.

Ничего из раздела «Решает агент» у пользователя не спрашивай.

## D. Переименование

**Не делай глобальную замену.** Сначала инвентаризация:

`rg -n "apptemplate|app-template"`

Затем правь каждый владеющий источник по отдельности:

| Что | Где |
|---|---|
| имя пакета | `package.json` |
| имя базы | `.env`, `.env.example`, `.github/workflows/deploy.yml` |
| имя куки сессии | `lib/auth/token.ts` |
| имя процесса и слаг | `.github/workflows/deploy.yml`, `backup.yml` |
| заголовки | `AGENTS.md`, `CLAUDE.md`, `README.md`, `app/layout.tsx` |
| правило `gh` | `.claude/settings.json` |
| имя тестовой базы | `.github/workflows/deploy.yml`, `scripts/prepare-e2e-db.mjs` |

Глобальный `sed` сломает половину молча: одно и то же слово в разных файлах
значит разное, и часть вхождений менять нельзя.

## E. Репозиторий

1. `git remote -v` — покажи, что origin сейчас указывает на шаблон.
2. Спроси адрес нового репозитория. Владелец создаёт его руками в профиле
   `webkoth` и даёт роль `admin` — без admin установка не сможет завести
   секреты Actions и ключ деплоя.
3. `git remote remove origin`
4. `git remote add origin <URL>`
5. `git push -u origin main`
6. Проверь права: `gh api repos/<владелец>/<репо> --jq .permissions.admin`
   должно вернуть `true`.

Если адреса ещё нет — оставь репозиторий без origin и скажи, что публикация
не настроена. Не открывай PR в шаблон.

## F. Локальная разработка

- Создай базу:
  - **Windows:** `psql -U postgres -c "CREATE ROLE <слаг> LOGIN PASSWORD '<слаг>' CREATEDB;"`
    и `psql -U postgres -c "CREATE DATABASE <слаг>_dev OWNER <слаг>;"`
  - **macOS/Linux:** `createdb <слаг>_dev`
- `cp .env.example .env`, подставь `DATABASE_URL`, сгенерируй
  `APP_AUTH_SECRET`:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
  и придумай `APP_BOOTSTRAP_PASSWORD`.
- `npm install`
- `npx prisma migrate dev`
- `npx prisma db seed`
- `npx playwright install chromium`
- `npm run dev`, открой http://localhost:3000, войди учёткой из
  `APP_BOOTSTRAP_*`, покажи пользователю главную страницу и раздел
  «Расходы». Останови dev-сервер.
- `node scripts/onboarding-check.mjs` — покажи таблицу.

## G. Ключ машины

```
ssh-keygen -t ed25519 -f ~/.ssh/<слаг>_ops -N "" -C "<слаг>-<имя>-<машина>"
```

Добавь в `~/.ssh/config`:

```
Host <слаг>-ops
    HostName 161.104.50.20
    User ops
    IdentityFile ~/.ssh/<слаг>_ops
```

Выведи публичный ключ (`~/.ssh/<слаг>_ops.pub`) с текстом: «Отправь этот
ключ владельцу — он даст доступ к серверу». Шаги H–J ждут этого; если ключ
ещё не добавлен, скажи об этом прямо и предложи вернуться позже.

## H. Контур

`ssh <слаг>-ops sudo app-provision <слаг>`

Скрипт сам выбирает порт, заводит базу, vhost, сертификат, cron резервных
копий и ops-скрипты. На выходе — адрес контура и публичный ключ репозитория.

Запиши адрес, порт и имя базы в раздел «Контур» файла `CHECKLIST.md`.

Если скрипт отказался из-за нехватки места или памяти — не обходи проверку.
Скажи владельцу: серверу нужно место, иначе новое приложение положит
соседние.

## I. Автоматическая доставка

1. Публичный ключ из шага H — в репозиторий как read-only Deploy key:
   `gh repo deploy-key add <файл> --title "<слаг>-server"`
   (ключ можно сохранить во временный файл и удалить после).
2. `gh secret set SERVER_HOST --body "161.104.50.20"`
3. Приватный ключ Actions — конвейером, **не показывая на экране**:
   `ssh <слаг>-ops sudo app-deploy-key <слаг> | gh secret set DEPLOY_SSH_KEY`

## J. Первая доставка

`git push origin main` — если после шага E ничего не менялось, сделай пустой
коммит или доставь изменения переименования.

Дождись прогона:
`gh run watch $(gh run list --branch main -L1 --json databaseId -q '.[0].databaseId') --exit-status`

Проверь контур: `curl -s -o /dev/null -w "%{http_code}" https://<слаг>.161.104.50.20.sslip.io`
Ответ 200 или 307 — контур жив.

Возьми пароль первого входа и передай его пользователю для владельца:
`ssh <слаг>-ops sudo app-secret <слаг> APP_BOOTSTRAP_PASSWORD`

Скажи прямо: этот пароль передаётся лично, после первого входа владелец его
меняет, а `APP_BOOTSTRAP_*` убирается из `/var/www/<слаг>/.env`.

## K. Завершение

1. Удали блоки между `BOOTSTRAP_ONLY_START` и `BOOTSTRAP_ONLY_END` из
   `AGENTS.md` и `CLAUDE.md`.
2. В `CHECKLIST.md` поставь состояние `завершена ГГГГ-ММ-ДД` и отметь
   чек-листы «Проверки окружения» и «После установки».
3. Прогони `node scripts/onboarding-check.mjs` — всё должно быть OK.
4. Доставь это обычным `/ship`.
5. Скажи пользователю итог: адрес контура, его учётная запись, что осталось
   у владельца, и что работа над фичами начинается со слов «хочу сделать …».
