export type LegalText = {
  title: string;
  /** Markdown. */
  body: string;
  version: number;
  effectiveAt: string;
  draft: boolean;
};

export function parseLegalText(raw: unknown): LegalText {
  if (!raw || typeof raw !== "object") throw new TypeError("Object expected");
  const v = raw as Record<string, unknown>;
  if (
    typeof v.title !== "string" ||
    typeof v.body !== "string" ||
    typeof v.version !== "number" ||
    typeof v.effectiveAt !== "string" ||
    Number.isNaN(Date.parse(v.effectiveAt))
  )
    throw new TypeError("Damaged document");
  return {
    title: v.title,
    body: v.body,
    version: v.version,
    effectiveAt: v.effectiveAt,
    draft: v.draft !== false,
  };
}
