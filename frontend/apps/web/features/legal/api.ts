import type { Locale } from "../../i18n/messages";
import { parseLegalText } from "./model";

/** Null when there is no such document. */
export async function loadLegalText(
  locale: Locale,
  path: string,
  signal: AbortSignal,
) {
  const response = await fetch(`/api/v2/${locale}/legal/${path}`, {
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("HTTP " + response.status);
  return parseLegalText(await response.json());
}
