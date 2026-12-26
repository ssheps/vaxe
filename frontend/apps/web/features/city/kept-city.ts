import type { City } from "./locations";

export const keptCookie = "vaxe-city";
/** The city chosen by hand and whether nothing was written there yet. */
export type Kept = { city: City; quiet: boolean };
/** What the server already knows when it draws the page. */
export type Opening = Kept & { minutes: number };

/**
 * The page can start with the city of the last visit instead of asking for it
 * again. A place found by the browser is never kept, and the cookie ends with
 * the browser session.
 */
export function keep(kept: Kept | null) {
  const value = kept
    ? encodeURIComponent(JSON.stringify(kept)) + "; Path=/; SameSite=Lax"
    : "; Path=/; Max-Age=0; SameSite=Lax";
  try {
    document.cookie = keptCookie + "=" + value;
  } catch {
    // Cookie access can be disabled. The choice then lives until a reload.
  }
}
