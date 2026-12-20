import type { Locale } from "../../i18n/messages";

export type RequestResult = "accepted" | "invalid" | "limited" | "failed";

export async function requestCity(
  locale: Locale,
  slug: string,
  email: string,
): Promise<RequestResult> {
  try {
    const response = await fetch(`/api/v2/${locale}/cities/${slug}/requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 422) return "invalid";
    if (response.status === 429) return "limited";
    if (!response.ok) return "failed";
    const body: unknown = await response.json();
    return body &&
      typeof body === "object" &&
      "status" in body &&
      body.status === "accepted"
      ? "accepted"
      : "failed";
  } catch {
    return "failed";
  }
}

export const noRequests: string[] = [];
export function parseRequests(raw: string | null): string[] {
  if (raw === null) return noRequests;
  const slugs: unknown = JSON.parse(raw);
  if (
    !Array.isArray(slugs) ||
    slugs.length > 100 ||
    !slugs.every(
      (slug): slug is string =>
        typeof slug === "string" && /^[a-z0-9-]{1,80}$/.test(slug),
    )
  )
    throw new TypeError("Invalid city requests");
  return slugs;
}
