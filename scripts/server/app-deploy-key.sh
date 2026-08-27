#!/usr/bin/env bash
# Печатает приватный ключ Actions для одного приложения — и больше ничего.
# Вывод предназначен для конвейера в `gh secret set`, не для экрана.
set -euo pipefail
SLUG="${1:-}"
[[ "$SLUG" =~ ^[a-z][a-z0-9-]{1,30}$ ]] || { echo "неверный слаг" >&2; exit 1; }
KEY="/home/deploy/.ssh/${SLUG}_actions"
[[ -f "$KEY" ]] || { echo "ключ для ${SLUG} не найден" >&2; exit 1; }
cat "$KEY"
