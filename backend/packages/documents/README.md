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

## Решения

- Записи выполняются по одной под advisory lock: иначе два встречных перемещения замкнут дерево.
- Безвозвратного удаления нет. Документ с действующими вложенными архивировать нельзя.
- `slug` уникален, включая архив.
- Автор правки не сохраняется, пока вход общий для всех.
