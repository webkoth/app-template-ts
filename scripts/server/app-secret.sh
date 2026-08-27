#!/usr/bin/env bash
# Печатает одно значение из .env одного приложения. Нужен ровно для
# передачи пароля первого входа владельцу.
set -euo pipefail
SLUG="${1:-}"
NAME="${2:-}"
[[ "$SLUG" =~ ^[a-z][a-z0-9-]{1,30}$ ]] || { echo "неверный слаг" >&2; exit 1; }
[[ "$NAME" =~ ^[A-Z_][A-Z0-9_]*$ ]] || { echo "неверное имя переменной" >&2; exit 1; }
ENV_FILE="/var/www/${SLUG}/.env"
[[ -f "$ENV_FILE" ]] || { echo "нет ${ENV_FILE}" >&2; exit 1; }
grep -E "^${NAME}=" "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d '"'
