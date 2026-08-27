# Runbook: подготовка общего VPS к шаблону

Делается один раз на сервер, не на приложение. Дальше каждое приложение
заводит себе место само командой `app-provision`.

## Предпосылки (разведка до изменений)

```bash
nginx -T | grep -E 'server_name|listen|proxy_pass'
sudo -u deploy PM2_HOME=/home/deploy/.pm2 pm2 ls
sudo -u deploy node -v            # >= 26
sudo -u postgres psql -tAc "select version()"   # PostgreSQL 18
which certbot openssl ss
df -h /; free -h
```

## Установка скриптов

```bash
install -m 755 scripts/server/provision.sh      /usr/local/bin/app-provision
install -m 755 scripts/server/deprovision.sh    /usr/local/bin/app-deprovision
install -m 755 scripts/server/app-deploy-key.sh /usr/local/bin/app-deploy-key
install -m 755 scripts/server/app-secret.sh     /usr/local/bin/app-secret
```

## Пользователи

- `deploy` — владеет `/var/www/*`, запускает процессы pm2. Логин по ключу.
- `ops` — учётка специалистов. Своих прав не имеет: всё, что ей можно,
  перечислено в `/etc/sudoers.d/*-ops`, и добавляет туда строки сам
  `app-provision`.

Право запускать `app-provision` выдаётся один раз, вручную:

```
ops ALL=(root) NOPASSWD: /usr/local/bin/app-provision
```

Ключ специалиста добавляется в `/home/ops/.ssh/authorized_keys` владельцем —
это второе и последнее ручное действие в процессе.

## Проверка

```bash
sudo -u ops sudo -n app-provision 2>&1 | head -1   # «нужен слаг приложения»
```
