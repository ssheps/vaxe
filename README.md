# vaxe

Локальное окружение для разработки. Нужен запущенный Docker с Compose 2.20.2+
и поддержкой healthcheck.start_interval. PHP, Composer, Node.js и pnpm запускаются в контейнерах.

## Первый запуск

```sh
docker compose up -d --build --wait
make check
```

Первая команда также доступна как `make init`. При первом запуске Docker
загружает образы и зависимости из lock-файлов. На это может уйти несколько минут.

| Адрес | Назначение |
| --- | --- |
| [localhost:8080](http://localhost:8080/) | Next.js, стартовая страница |
| [localhost:8080/api/health](http://localhost:8080/api/health) | Проверка HTTP через Nginx и Symfony |
| [localhost:8081](http://localhost:8081/) | Kafbat UI для локальной Kafka |

Порты можно изменить через `HTTP_PORT` и `KAFKA_UI_PORT` в корневом файле
`.env`. Порты опубликованы только на 127.0.0.1. Доступ по HTTP, пароли
для разработки и Kafka с одним брокером предназначены для локальной машины.

## Работа с окружением

| Команда | Действие |
| --- | --- |
| `make up` | Запустить и дождаться готовности |
| `make ps` | Проверить состояние сервисов |
| `make logs` | Смотреть журналы |
| `make down` | Остановить контейнеры с сохранением томов |
| `make check` | Проверить запущенное окружение и типы фронтенда |
| `docker compose exec backend php bin/console about` | Проверить Symfony |
| `docker compose exec frontend pnpm build` | Собрать веб-приложение |

## Сервисы

- `nginx` направляет запросы к `/api` в PHP-FPM, остальные в Next.js.
- `backend/` содержит Symfony 7.4 LTS на PHP 8.5, Doctrine и Messenger.
  При запуске контейнера Messenger подготавливает таблицу транспорта async в PostgreSQL.
  Бизнес-обработчиков и фоновых воркеров пока нет.
- `frontend/apps/web/` содержит Next.js, React и TypeScript в pnpm workspace.
  Готовый UI-кит не подключён.
- PostgreSQL 17 хранит данные в томе `pgdata`. PostGIS и pgvector
  включаются при первом создании базы. Redis используется для кеша Symfony.
- Брокер Kafka доступен в сети Compose по адресу `kafka:9092`.
  В PHP установлен ext-rdkafka. События приложения пока не публикуются.

Не используйте `docker compose down -v`, если нужно сохранить данные PostgreSQL и Kafka.

## Xdebug и PhpStorm

Открывайте в IDE корень `vaxe`. Для Docker Compose укажите корневой
`compose.yaml`, сервис `backend` и рабочую директорию контейнера `/app`.
Настройки Compose опциональны. Чтобы изменить их, скопируйте `.env.example`
в корневой `.env` и пересоздайте backend через `docker compose up -d --wait backend`.
Symfony отдельно читает `backend/.env` и `backend/.env.local`.
Не подставляйте их в поле Environment files конфигурации Compose.

1. В Settings → PHP → Servers добавьте сервер `vaxe`, host `localhost`,
   port `8080` (или HTTP_PORT), debugger Xdebug.
   В Use path mappings сопоставьте локальную папку `backend` с `/app`.
2. В PHP → Debug проверьте порт 9003. Включите Run → Start Listening for
   PHP Debug Connections и поставьте точку останова на возврате ответа в
   `backend/src/Controller/HealthController.php`.
3. В Postman отправьте GET
   `http://localhost:8080/api/health?XDEBUG_TRIGGER=PHPSTORM`.
   После остановки нажмите Resume. Ожидается HTTP 200 и `{"status":"ok"}`.

По умолчанию отладка запускается по триггеру. Обычные проверки Compose
его не передают. Для отладки CLI используйте
`docker compose exec -e XDEBUG_TRIGGER=PHPSTORM backend php bin/console about`.
Для отключения задайте `XDEBUG_MODE=off` в корневом `.env` и пересоздайте backend.
Порт 9003 слушает IDE на хосте, публиковать его из контейнера не нужно.
