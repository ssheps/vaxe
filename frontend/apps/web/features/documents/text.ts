import { ApiError } from "./api.ts";
import type { Status } from "./model.ts";

export const statusNames: Record<Status, string> = {
  draft: "Черновик",
  active: "Действует",
  implemented: "Реализовано",
  obsolete: "Устарело",
};
export const typeNames: Record<string, string> = {
  page: "Страница",
  rule: "Правило",
  spec: "Спецификация",
  decision: "Решение",
  guide: "Руководство",
  role: "Роль",
};
const problems: Record<string, string> = {
  unauthorized:
    "Нужен вход. Текст в форме сохранён, войдите в другой вкладке и повторите.",
  slug_taken: "Этот адрес уже занят, возможно, документом из архива.",
  version_conflict:
    "Документ изменили в другом месте. Скопируйте свой текст и откройте документ заново.",
  document_cycle: "Нельзя переместить документ внутрь его же раздела.",
  parent_unavailable: "Родительский документ в архиве или не существует.",
  document_has_children:
    "Сначала переместите или архивируйте вложенные документы.",
  document_archived: "Документ в архиве. Сначала восстановите его.",
  document_not_archived: "Документ уже восстановлен.",
  document_not_found: "Документ не найден.",
};
const fieldNames: Record<string, string> = {
  slug: "адрес",
  title: "название",
  body: "текст",
  tags: "теги",
  position: "порядок",
  type: "тип",
  status: "статус",
  parentId: "родитель",
};
export function explain(error: unknown) {
  if (!(error instanceof ApiError))
    return "Нет связи с сервером. Проверьте подключение и повторите.";
  if (error.code === "invalid_input") {
    const names = error.fields.map((field) => {
      const name = field.replace(/^document\./, "").replace(/\[.*$/, "");
      return fieldNames[name] ?? name;
    });
    return `Проверьте поля: ${[...new Set(names)].join(", ")}.`;
  }
  return problems[error.code] ?? "Сервер не смог выполнить запрос. Повторите.";
}
export function formatTime(value: string) {
  return new Date(value).toLocaleString("ru", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
