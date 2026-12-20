# vaxe/documents

Переиспользуемые иерархические документы: дерево, Markdown, теги, статусы, архив и история версий.
Пакет не зависит от кода приложения. Код `App\\` здесь запрещён.

## Подключение

1. Зарегистрировать `VaxeDocumentsBundle`, в `vaxe_documents.entity_manager` указать менеджер Doctrine с маппингом `src/Entity`.
2. Применить миграции: `doctrine:migrations:migrate --configuration=packages/documents/migrations.yaml --em=<менеджер>`.
3. Если нужен HTTP, импортировать `config/routes.php` и задать `vaxe_documents.api_key`. Пустой ключ выключает API.

Без третьего шага доступны только сервисы `DocumentEditor` и `DocumentLibrary`.

## HTTP

Доступ: заголовок `Authorization: Bearer <ключ>` или cookie после `POST /session`. Префикс в Vaxe — `/api/docs/v1`.

| Запрос | Действие |
|---|---|
| `GET /documents` | Список без текстов. Параметры `q`, `tag`, `type`, `status`, `archived`, `limit` до 200, `offset` |
| `POST /documents` | Создать. Обязательны `slug` и `title` |
| `GET /documents/{id}` | Документ с текстом |
| `PUT /documents/{id}` | Заменить целиком: `{"version": 1, "document": {...}}` |
| `POST /documents/{id}/archive`, `/restore` | Архив и восстановление: `{"version": 1}` |
| `GET /documents/{id}/revisions`, `/revisions/{version}` | История |
| `GET /tags` | Теги действующих документов |

Ошибка — `{"code": "...", "fields": []}`. Устаревшая `version` даёт 409 `version_conflict`.

## Копия и перенос данных

- `vaxe:documents:export <файл>` сохраняет документы, архив, теги и всю историю. Существующий файл не перезаписывает.
- `vaxe:documents:import <файл>` заполняет только пустую базу. При любой ошибке не меняет ничего.

В Vaxe есть `make docs-export` и `make docs-import FILE=var/docs/<имя>.json`. Копии лежат в `backend/var/docs`, вне Git.
Храните их отдельно: каталог `var` и тома Docker не являются резервной копией.

## Переезд в отдельный репозиторий

Перенести:

- `backend/packages/documents` — пакет с миграциями и тестами. Интеграционные тесты ждут соединение `docs` с базой `vaxe_doc_test`.
- `frontend/apps/web/features/documents`, `app/admin/docs/page.tsx` и `tests/documents.*` — интерфейс.
  Зависимости: `next`, `react`, `react-markdown`, `remark-gfm`. Шрифт Manrope необязателен.

Порядок:

1. Остановить правки в старой базе и выполнить `make docs-export`.
2. В новом приложении подключить пакет по шагам выше с префиксом `/api/docs/v1`, применить миграции, задать новый ключ, импортировать файл.
   API и интерфейс должны открываться с одного адреса.
3. Сделать экспорт из новой базы и сравнить с исходным файлом: они должны совпасть побайтно.
4. В Vaxe задать `VAXE_DOC_URL` в корневом `.env` и выполнить `make up`. `/admin/docs` начнёт перенаправлять туда, ссылки на документы сохранятся.
5. Удалить `DOCS_API_KEY` в Vaxe: старый API закроется, данные останутся для отката.
6. После проверки удалить из Vaxe перенесённые каталоги, `vaxe_documents.yaml`, соединение и менеджер `docs` в `doctrine.yaml`,
   маршрут `docs`, строку в `bundles.php`, зависимость в `composer.json` и цели `docs-*` в Makefile. Базу `vaxe_doc` удалять последней.

## Решения

- Записи выполняются по одной под advisory lock: иначе два встречных перемещения замкнут дерево.
- Безвозвратного удаления нет. Документ с действующими вложенными архивировать нельзя.
- `slug` уникален, включая архив.
- Автор правки не сохраняется, пока вход общий для всех.
