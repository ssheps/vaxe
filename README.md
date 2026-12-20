# vaxe

Локальное окружение для разработки. Нужен запущенный Docker с Compose 2.20.2+
и поддержкой healthcheck.start_interval. PHP, Composer, Node.js и pnpm запускаются в контейнерах.

[AGENTS.md](AGENTS.md) указывает на локальные инструкции в `.agents/`. Они не входят в Git и отсутствуют в свежем клоне.
[Ревью первой версии ленты](docs/reviews/city-notes.md) объясняет серверные решения. [Ревью фронтенда](docs/reviews/frontend.md) описывает клиентские проверки и ограничения.

## Первый запуск

```sh
make init
make check
```

`make init` собирает и запускает контейнеры, затем отдельно запускает
`make migrate` и `make fixtures`. Для уже запущенного окружения после обновления зависимостей
выполните `docker compose exec backend composer install`, затем `make migrate`.
Для локальной демонстрации нужны фикстуры. При первом запуске Docker
загружает образы и зависимости из lock-файлов. На это может уйти несколько минут.

| Адрес | Назначение |
| --- | --- |
| [localhost:8080](http://localhost:8080/) | Next.js, стартовая страница |
| [localhost:8080/api/health](http://localhost:8080/api/health) | Проверка HTTP через Nginx и Symfony |
| [Пульс Нячанга](http://localhost:8080/api/v1/cities/nha-trang/notes) | До трёх заметок из PostgreSQL. Фикстуры создают три демозаписи. |
| [localhost:8081](http://localhost:8081/) | Kafbat UI для локальной Kafka |

Порты можно изменить через `HTTP_PORT` и `KAFKA_UI_PORT` в корневом файле
`.env`. Порты опубликованы только на 127.0.0.1. Доступ по HTTP, пароли
для разработки и Kafka с одним брокером предназначены для локальной машины.

## Язык интерфейса и заметок

В шапке доступны Русский (RU, по умолчанию), English (EN) и Tiếng Việt (VI).
Next.js читает cookie `vaxe-locale` при серверном рендеринге. Смена языка обновляет
интерфейс и загружает заметки без перезагрузки страницы. Выбор сохраняется на год,
если браузер разрешает cookie. Введённые пользователем заголовки остаются в оригинале.

- Словари интерфейса и подписей находятся в `frontend/apps/web/i18n/messages.ts`.
  Фильтры и время сборов используют коды. Существующие русские значения демопрофиля
  преобразуются при чтении. Закладки привязаны к ID статьи.
- `GET /api/v2/{locale}/cities/{city}/notes` поддерживает [ru](http://localhost:8080/api/v2/ru/cities/nha-trang/notes),
  [en](http://localhost:8080/api/v2/en/cities/nha-trang/notes) и [vi](http://localhost:8080/api/v2/vi/cities/nha-trang/notes).
  В v2 `tags` содержит упорядоченные коды, `locale` указывает фактический язык статьи.
  Если для статьи нет перевода, API возвращает русский оригинал с `locale=ru`.
  Неизвестный язык в пути возвращает 404. Контракт v1 с русскими подписями сохранён.
- Оригиналы находятся в `notes`, переводы заголовка, абзацев и идеи сбора — в
  `note_translations` с уникальным ключом по заметке и языку. На существующей локальной
  базе выполните `make migrate` и `make fixtures`. Повторная загрузка добавляет
  отсутствующие переводы, сохраняя ручные правки. В production тексты загружаются отдельно.

## База знаний vaxe-doc

[localhost:8080/admin/docs](http://localhost:8080/admin/docs) хранит документы в отдельной базе `vaxe_doc`.
`make docs-init` создаёт базу и случайный ключ `DOCS_API_KEY` в `backend/.env.local`.
Он нужен для входа. Без ключа API и интерфейс выключены, поэтому на других стендах модуль не работает.
API и устройство описаны в [пакете documents](backend/packages/documents/README.md).

## Работа с окружением

| Команда | Действие |
| --- | --- |
| `make up` | Запустить и дождаться готовности |
| `make ps` | Проверить состояние сервисов |
| `make logs` | Смотреть журналы |
| `make down` | Остановить контейнеры с сохранением томов |
| `make migrate` | Применить только миграции схемы |
| `make fixtures` | Добавить недостающие демоданные в dev без очистки таблиц и перезаписи статей |
| `make test` | Подготовить отдельную БД с суффиксом `_test` и выполнить PHPUnit. Тестовые данные откатываются транзакцией |
| `make backend-check` | PHPUnit, Composer, контейнер Symfony, согласованность схемы Doctrine и PHPStan уровня 8 |
| `make frontend-check` | Проверить TypeScript, ESLint, форматирование и unit-тесты |
| `make frontend-e2e` | Проверить страницу через Nginx в Chromium с Playwright и axe. Нужны работающие сервисы, демозаметки и сеть для временного контейнера |
| `make check` | Выполнить backend-check и frontend-check, проверить окружение и HTTP. Браузерные тесты и production-сборка запускаются отдельно |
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
