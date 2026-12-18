#!/usr/bin/env bash
# Заводит место под новое приложение на общем VPS.
# Ставится как /usr/local/bin/app-provision, запускается через sudo.
#
# Ничего не создаёт, пока все проверки не прошли: половина контура хуже,
# чем его отсутствие — её потом никто не найдёт и не уберёт.
set -euo pipefail

SLUG="${1:-}"
PORT_FROM=3020
PORT_TO=3099
MIN_FREE_MB=4096      # место под сборку Next.js и node_modules
MIN_FREE_RAM_MB=512   # чтобы не выдавить соседей в swap
BASE_DOMAIN="${APP_BASE_DOMAIN:-}"

die() { echo "ОШИБКА: $*" >&2; exit 1; }

[[ -n "$SLUG" ]] || die "нужен слаг приложения: app-provision <слаг>"
[[ "$SLUG" =~ ^[a-z][a-z0-9-]{1,30}$ ]] || die "слаг: латиница в нижнем регистре, цифры и дефис, 2–31 символ"
[[ "$BASE_DOMAIN" =~ ^[a-z0-9-]+(\.[a-z0-9-]+)+$ ]] || die "задайте APP_BASE_DOMAIN в настройках сервера"
[[ $EUID -eq 0 ]] || die "запускать через sudo"

# --- Проверки: слаг свободен ---
[[ -d "/var/www/$SLUG" ]] && die "каталог /var/www/$SLUG уже есть"
[[ -f "/etc/nginx/conf.d/${SLUG}.conf" ]] && die "конфиг nginx ${SLUG}.conf уже есть"
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='${SLUG}_prod'" | grep -q 1 \
  && die "база ${SLUG}_prod уже есть"
sudo -u deploy PM2_HOME=/home/deploy/.pm2 pm2 describe "$SLUG" >/dev/null 2>&1 \
  && die "процесс pm2 $SLUG уже есть"

# --- Проверки: ресурсы ---
FREE_MB=$(df -Pm / | awk 'NR==2 {print $4}')
[[ "$FREE_MB" -ge "$MIN_FREE_MB" ]] || die "на / свободно ${FREE_MB} МБ, нужно ${MIN_FREE_MB}"
FREE_RAM_MB=$(free -m | awk '/^Mem:/ {print $7}')
[[ "$FREE_RAM_MB" -ge "$MIN_FREE_RAM_MB" ]] || die "свободной памяти ${FREE_RAM_MB} МБ, нужно ${MIN_FREE_RAM_MB}"

# --- Свободный порт ---
PORT=""
for p in $(seq "$PORT_FROM" "$PORT_TO"); do
  if ! ss -ltn "sport = :$p" | grep -q LISTEN; then PORT="$p"; break; fi
done
[[ -n "$PORT" ]] || die "свободных портов в диапазоне ${PORT_FROM}–${PORT_TO} нет"

# --- Откат при сбое посередине ---
#
# Взводится ЗДЕСЬ, а не раньше: всё, что выше, — проверки, и ни одна из них
# ничего не создала. Если поставить откат до них, отказ «каталог уже есть»
# сам вызовет снятие — и попытка провизионировать занятый слаг снесёт
# работающее приложение вместе с базой. Проверка занятости обязана
# отказывать, а не удалять.
#
# Ниже начинается создание, и вот его половина хуже отсутствия: упавший
# certbot (лимит сертификатов, недоступный домен) без отката оставил бы
# базу, каталог с секретами и ключи, а повторный запуск отказал бы, потому
# что каталог уже есть.
PROVISIONED=0
cleanup() {
  [[ "$PROVISIONED" -eq 1 ]] && return 0
  echo "Откатываю незавершённый провижининг ${SLUG}…" >&2
  /usr/local/bin/app-deprovision "$SLUG" --force >&2 || true
}
trap cleanup EXIT

DOMAIN="${SLUG}.${BASE_DOMAIN}"
DB_PASS=$(openssl rand -hex 24)
AUTH_SECRET=$(openssl rand -hex 32)
FIRST_PASSWORD=$(openssl rand -hex 24)

echo "Готовлю $SLUG: порт $PORT, домен $DOMAIN"

# --- PostgreSQL ---
# Идентификаторы в кавычках. Слаг допускает дефис, а PostgreSQL без кавычек
# на нём спотыкается: CREATE ROLE smoke-app_app — синтаксическая ошибка, и
# любой слаг с дефисом не заводился бы вовсе.
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
CREATE ROLE "${SLUG}_app" LOGIN PASSWORD '${DB_PASS}';
CREATE DATABASE "${SLUG}_prod" OWNER "${SLUG}_app";
SQL

# --- Каталог и окружение ---
install -d -o deploy -g deploy -m 755 "/var/www/$SLUG"
install -o deploy -g deploy -m 600 /dev/null "/var/www/$SLUG/.env"
cat > "/var/www/$SLUG/.env" <<ENV
DATABASE_URL="postgresql://${SLUG}_app:${DB_PASS}@localhost:5432/${SLUG}_prod"
APP_ENV="production"
APP_AUTH_SECRET="${AUTH_SECRET}"
COOKIE_SECURE="true"
APP_BOOTSTRAP_LOGIN="admin"
APP_BOOTSTRAP_PASSWORD="${FIRST_PASSWORD}"
APP_BOOTSTRAP_NAME="Администратор"
ENV
chown deploy:deploy "/var/www/$SLUG/.env"
chmod 600 "/var/www/$SLUG/.env"

# Порт нужен деплою: он поднимает процесс, если тот ещё не существует.
echo "PORT=${PORT}" > "/var/www/$SLUG/.deploy-env"
chown deploy:deploy "/var/www/$SLUG/.deploy-env"
chmod 644 "/var/www/$SLUG/.deploy-env"

# --- Ключ 1: сервер → GitHub (тянуть приватный репозиторий) ---
sudo -u deploy ssh-keygen -q -t ed25519 -N "" \
  -f "/home/deploy/.ssh/${SLUG}_repo" -C "${SLUG}-repo@server"
cat >> /home/deploy/.ssh/config <<CFG

Host github.com-${SLUG}
    HostName github.com
    User git
    IdentityFile ~/.ssh/${SLUG}_repo
CFG
chown deploy:deploy /home/deploy/.ssh/config
chmod 600 /home/deploy/.ssh/config

# --- Ключ 2: Actions → сервер ---
# Приватную часть не печатаем: её забирает app-deploy-key по конвейеру.
# Комментарий ключа — якорь, по которому его найдёт app-deprovision.
sudo -u deploy ssh-keygen -q -t ed25519 -N "" \
  -f "/home/deploy/.ssh/${SLUG}_actions" -C "${SLUG}-actions@server"
cat "/home/deploy/.ssh/${SLUG}_actions.pub" >> /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys

# --- nginx ---
# Heredoc без кавычек — иначе не подставятся $SLUG и $PORT. Значит любая
# переменная nginx внутри обязана быть экранирована обратным слэшем, включая
# упомянутые в комментариях: под set -u неэкранированная переменная роняет
# скрипт с «unbound variable», и bash -n этого не поймает — ошибка возникает
# при выполнении, а не при разборе.
# Файл кладётся в conf.d, а не в sites-available. Пару sites-available/
# sites-enabled подключает не сам nginx, а строка include в nginx.conf,
# которую добавляет сборка Debian и которой на конкретном сервере может не
# быть. conf.d включён в nginx.conf у всех сборок. Цена ошибки высока и
# молчалива: незагруженный конфиг проходит nginx -t (проверять нечего), а
# certbot, не найдя нашего server_name, дописывает TLS в файл с
# default_server — то есть в конфиг чужого приложения.
cat > "/etc/nginx/conf.d/${SLUG}.conf" <<CONF
server {
    listen 80;
    server_name ${DOMAIN};
    location / {
        proxy_pass http://127.0.0.1:${PORT};
        proxy_set_header Host \$host;
        # Адрес сокета, а не цепочка: \$proxy_add_x_forwarded_for дописывает
        # реальный адрес к тому, что прислал клиент, и первый сегмент там
        # подконтролен клиенту. Ограничение попыток по адресу читает
        # X-Real-IP именно поэтому.
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
CONF
nginx -t   # обязательно до reload: битый конфиг положит все сайты сервера
systemctl reload nginx

# Записан не значит загружен. nginx -T печатает действующую конфигурацию
# целиком, после всех include. Если нашего домена там нет — дальше нельзя:
# certbot припишет сертификат к чужому серверу, и обнаружится это не сразу.
nginx -T 2>/dev/null | grep -q "server_name ${DOMAIN};" \
  || die "nginx не подхватил ${DOMAIN}: проверь, что nginx.conf включает conf.d/*.conf"

certbot --nginx -n --agree-tos --redirect -d "$DOMAIN" --register-unsafely-without-email
nginx -t && systemctl reload nginx

# --- Ежедневная копия базы ---
install -d -o deploy -g deploy "/home/deploy/backups/$SLUG"
# Пароль роли — в .pgpass пользователя deploy, а не в строке cron:
# /etc/cron.d читается всеми, и пароль базы оказался бы у любого на сервере.
touch /home/deploy/.pgpass
chmod 600 /home/deploy/.pgpass
chown deploy:deploy /home/deploy/.pgpass
echo "localhost:5432:${SLUG}_prod:${SLUG}_app:${DB_PASS}" >> /home/deploy/.pgpass

cat > "/etc/cron.d/${SLUG}-backup" <<CRON
# Ночная копия ${SLUG}_prod. Хранение: 14 дней плюс по одной на 1-е число.
#
# Месячная копия узнаётся по дню в имени, а не по подстроке '-01-'. Имя вида
# ${SLUG}-2026-01-15-0317.sql.gz тоже содержит '-01-' — в позиции месяца, — и
# по такому шаблону январские копии не удалялись бы никогда. Шаблон привязан
# к хвосту имени: за днём идут часы-минуты и расширение.
#
# Роль указана явно. Без -U pg_dump пошёл бы в базу под ролью deploy —
# такой в PostgreSQL нет, и копия не снималась бы каждую ночь молча.
# Ошибки идут в лог, а не в /dev/null: незаметно сломанный бэкап хуже
# отсутствующего, потому что на него рассчитывают.
17 3 * * * deploy pg_dump -U ${SLUG}_app -h localhost ${SLUG}_prod 2>>/home/deploy/backups/${SLUG}/backup.log | gzip > /home/deploy/backups/${SLUG}/${SLUG}-\$(date +\%F-\%H\%M).sql.gz
37 3 * * * deploy find /home/deploy/backups/${SLUG} -name '*.sql.gz' -mtime +14 ! -name '*-01-[0-9][0-9][0-9][0-9].sql.gz' -delete
CRON
chmod 644 "/etc/cron.d/${SLUG}-backup"

# --- Ops-скрипты ---
cat > "/usr/local/bin/${SLUG}-status" <<OPS
#!/usr/bin/env bash
set -u
export PM2_HOME=/home/deploy/.pm2
pm2 describe ${SLUG} | grep -E 'status|uptime|restarts' || echo "процесс ${SLUG} не запущен"
echo "HTTP: \$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:${PORT}/)"
# Запасное значение подставляется раскрытием переменной, а не через || после
# head: head завершается успешно и на пустом вводе, поэтому запасной echo не
# срабатывал бы никогда — строка молча оставалась бы пустой, и «копий нет»
# выглядело бы как обычный вывод. Проверено на живом контуре.
LAST=\$(ls -t /home/deploy/backups/${SLUG}/*.sql.gz 2>/dev/null | head -1)
echo "последняя копия: \${LAST:-нет}"
OPS
cat > "/usr/local/bin/${SLUG}-logs" <<OPS
#!/usr/bin/env bash
set -u
LINES=\${1:-100}
[ "\$LINES" -gt 1000 ] && LINES=1000
export PM2_HOME=/home/deploy/.pm2
pm2 logs ${SLUG} --lines "\$LINES" --nostream
OPS
chmod 755 "/usr/local/bin/${SLUG}-status" "/usr/local/bin/${SLUG}-logs"

# --- Права ops ---
cat > "/etc/sudoers.d/${SLUG}-ops" <<SUDO
ops ALL=(root) NOPASSWD: /usr/local/bin/${SLUG}-status, /usr/local/bin/${SLUG}-logs, /usr/local/bin/app-deploy-key ${SLUG}, /usr/local/bin/app-secret ${SLUG} *
SUDO
chmod 440 "/etc/sudoers.d/${SLUG}-ops"
visudo -c -f "/etc/sudoers.d/${SLUG}-ops"

PROVISIONED=1

# --- Итог ---
cat <<OUT

Готово. Контур $SLUG подготовлен.

  Адрес:        https://${DOMAIN}
  Порт:         ${PORT}
  База:         ${SLUG}_prod

Публичный ключ для Deploy keys репозитория (доступ только на чтение):

$(cat "/home/deploy/.ssh/${SLUG}_repo.pub")

Дальше:
  1. добавь ключ выше в репозиторий: Settings → Deploy keys (read-only);
  2. приватный ключ для Actions забери конвейером, не показывая на экране:
     ssh ops@<сервер> sudo app-deploy-key ${SLUG} | gh secret set DEPLOY_SSH_KEY
  3. передай владельцу случайный пароль первого входа из защищённого
     файла окружения по закрытому каналу. Не печатай пароль в лог.
     После создания личной учётной записи отключи временную.
OUT
