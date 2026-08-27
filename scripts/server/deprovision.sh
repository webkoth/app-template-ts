#!/usr/bin/env bash
# Снимает всё, что завёл app-provision для одного слага.
#
# База сносится вместе с данными. Поэтому по умолчанию скрипт требует
# подтверждения словом, а не флагом: --force нужен только откату при сбое,
# где подтверждать некому и терять нечего.
set -uo pipefail

SLUG="${1:-}"
FORCE="${2:-}"

die() { echo "ОШИБКА: $*" >&2; exit 1; }

[[ "$SLUG" =~ ^[a-z][a-z0-9-]{1,30}$ ]] || die "слаг: латиница, цифры, дефис"
[[ $EUID -eq 0 ]] || die "запускать через sudo"

if [[ "$FORCE" != "--force" ]]; then
  LAST=$(ls -t "/home/deploy/backups/${SLUG}"/*.sql.gz 2>/dev/null | head -1 || true)
  cat <<WARN
Будет снято приложение ${SLUG}: база ${SLUG}_prod со всеми данными, роль,
каталог, vhost, процесс pm2, cron резервного копирования и права ops.

Последняя резервная копия: ${LAST:-нет ни одной}

Копии в /home/deploy/backups/${SLUG}/ не удаляются — забрать их можно и после.
WARN
  read -r -p "Введи слаг ещё раз, чтобы подтвердить: " CONFIRM
  [[ "$CONFIRM" == "$SLUG" ]] || die "не подтверждено"
fi

# Без set -e: снимаем всё, что найдётся, и не останавливаемся на том,
# чего уже нет. Именно это нужно и откату, и повторному запуску.
export PM2_HOME=/home/deploy/.pm2
sudo -u deploy pm2 delete "$SLUG" 2>/dev/null
sudo -u deploy pm2 save 2>/dev/null

rm -f "/etc/cron.d/${SLUG}-backup"
rm -f "/usr/local/bin/${SLUG}-status" "/usr/local/bin/${SLUG}-logs"
rm -f "/etc/sudoers.d/${SLUG}-ops"

rm -f "/etc/nginx/sites-enabled/${SLUG}" "/etc/nginx/sites-available/${SLUG}"
nginx -t && systemctl reload nginx

sudo -u postgres psql -v ON_ERROR_STOP=0 <<SQL
DROP DATABASE IF EXISTS ${SLUG}_prod;
DROP ROLE IF EXISTS ${SLUG}_app;
SQL

rm -rf "/var/www/${SLUG}"
rm -f "/home/deploy/.ssh/${SLUG}_repo" "/home/deploy/.ssh/${SLUG}_repo.pub"
rm -f "/home/deploy/.ssh/${SLUG}_actions" "/home/deploy/.ssh/${SLUG}_actions.pub"

# Из общих файлов вычищаем только свои строки, чужие не трогаем.
for f in /home/deploy/.ssh/authorized_keys /home/deploy/.ssh/config /home/deploy/.pgpass; do
  [[ -f "$f" ]] || continue
  sed -i "/${SLUG}[-_]/d" "$f"
done

echo "Снято: ${SLUG}. Резервные копии остались в /home/deploy/backups/${SLUG}/"
