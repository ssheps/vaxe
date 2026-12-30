# vaxe

Локальное окружение для разработки. Нужен запущенный Docker с Compose 2.24.4+
и поддержкой healthcheck.start_interval. PHP, Composer, Node.js и pnpm запускаются в контейнерах.

Правила, требования, спецификации и справка по командам хранятся в [vaxe-doc](#база-знаний-vaxe-doc).
В репозитории остаётся только то, что нужно для запуска.

## Первый запуск

```sh
make init
make check
```

`make init` собирает и запускает контейнеры, затем отдельно запускает
`make migrate`, `make fixtures`, `make city-configs`, `make city-places`, `make legal` и `make admin-key`. Для уже запущенного окружения
после обновления зависимостей выполните `docker compose exec backend composer install` и
`docker compose exec frontend pnpm install`, затем `make migrate`, `make city-configs`, `make city-places` и `make legal`.
`make city-configs` проверяет `backend/resources/city-configs` и загружает конфиги городов, `make city-places` —
улицы, дома и места для поиска адреса из `backend/resources/city-places` (данные © OpenStreetMap, ODbL),
`make legal` — документы, которые человек принимает при входе, из `backend/resources/legal`. Без них сайт только читают.
Для локальной демонстрации нужны фикстуры. При первом запуске Docker
загружает образы и зависимости из lock-файлов. На это может уйти несколько минут.

| Адрес | Назначение |
| --- | --- |
| [localhost:8080](http://localhost:8080/) | Next.js, стартовая страница |
| [localhost:8080/api/health](http://localhost:8080/api/health) | Проверка HTTP через Nginx и Symfony |
| [Заметки города](http://localhost:8080/api/v1/cities/nha-trang/notes) | До трёх заметок из PostgreSQL. Фикстуры создают только города, заметок в них нет. |
| [localhost:8080/admin](http://localhost:8080/admin) | Админка: просмотр конфигов городов. Ключ — `ADMIN_KEY` в `backend/.env.local`, его создаёт `make admin-key`. Без ключа админка закрыта |
| [localhost:8081](http://localhost:8081/) | Kafbat UI для локальной Kafka |

Порты можно изменить через `HTTP_PORT` и `KAFKA_UI_PORT` в корневом файле
`.env`. Порты опубликованы только на 127.0.0.1. Доступ по HTTP, пароли
для разработки и Kafka с одним брокером предназначены для локальной машины.

## Стенд ветки

В основной папке живёт общий стенд на `main`. У рабочей копии ветки свой: отдельные контейнеры, база и порт 8091–8099.

| Команда | Действие |
| --- | --- |
| `make stand` | Поднять или обновить стенд этой ветки, загрузить данные, прогреть сайт и напечатать адрес |
| `make stands` | Все стенды: адрес, ветка, память |
| `make stand-stop` | Остановить, данные остаются |
| `make stand-remove` | Показать, что исчезнет. `SURE=yes` удаляет вместе с базой |

Две последние команды принимают `NAME=vaxe-…` для другого стенда. Имя и порт записаны в `.env` рабочей копии,
поэтому `make check`, `make down` и прямые команды `docker compose` действуют на стенд своей ветки.
Kafka на нём не запускается, при необходимости: `COMPOSE_PROFILES=kafka make up`.
Правила веток и стендов: `bin/docs read rules-branches`.

## Демо входа и событий

`VAXE_DEMO=1` в корневом `.env` включает вымышленные аккаунты Google и Apple и почту, из которой ничего не уходит.
После правки выполните `make up`. Каждый браузер, в том числе окно инкогнито и телефон, получает своих людей.
Кнопка «Демо» справа внизу показывает письма этого браузера. При `APP_ENV=prod` демо не работает.

`make phone` открывает сайт всей домашней сети и печатает адрес для телефона, `make phone-off` закрывает его.

## База знаний vaxe-doc

[localhost:8080/admin/docs](http://localhost:8080/admin/docs) хранит документы в отдельной базе `vaxe_doc`.
`make docs-init` создаёт базу и случайный ключ `DOCS_API_KEY` в `backend/.env.local`. Он нужен для входа.
Без ключа API и интерфейс выключены, поэтому на других стендах модуль не работает.

Документов нет в Git. После первого запуска база пуста: положите копию в `backend/var/docs` и загрузите её.

```sh
make docs-import FILE=var/docs/<имя>.json
```

После заметных правок делайте новую копию через `make docs-export` и храните её вне проекта.

ИИ-агенты и люди в терминале читают базу командой `bin/docs`. Она берёт ключ сама, работает из любого worktree
и обращается к `VAXE_DOC_URL` или локальному стенду. Адрес и ключ можно переопределить через окружение.

| Команда | Действие |
| --- | --- |
| `bin/docs` | Оглавление |
| `bin/docs find часовой пояс` | Поиск с выдержками |
| `bin/docs read operations system` | Тексты документов. Здесь — команды проекта и устройство системы |
| `bin/docs api GET /tags` | Остальной API из [пакета documents](backend/packages/documents/README.md) |

Не используйте `docker compose down -v`, если нужно сохранить документы и данные PostgreSQL и Kafka.
