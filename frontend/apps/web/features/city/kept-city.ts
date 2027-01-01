import type { City } from "./locations";

export const keptCookie = "vaxe-city";
/** The last supported city and whether nothing was written there yet. */
export type Kept = { city: City; quiet: boolean };
/** What the server already knows when it draws the page. */
export type Opening = Kept & { minutes: number };

const month = 30 * 24 * 60 * 60;

/**
 * The page can start with the city of the last visit instead of asking for it
 * again. Only the city is kept, never the point where the browser found the guest.
 */
export function keep(kept: Kept | null) {
  const value = kept
    ? encodeURIComponent(JSON.stringify(kept)) +
      `; Path=/; Max-Age=${month}; SameSite=Lax`
    : "; Path=/; Max-Age=0; SameSite=Lax";
  try {
    document.cookie = keptCookie + "=" + value;
  } catch {
    // Cookie access can be disabled. The choice then lives until a reload.
  }
}

const handKey = "vaxe.by-hand";

/** A city chosen by hand holds until the tab is closed: the real place does not take it away. */
export function holdChoice() {
  try {
    sessionStorage.setItem(handKey, "1");
  } catch {
    // Without the storage the choice holds until a reload.
  }
}
export function choiceHolds() {
  try {
    return sessionStorage.getItem(handKey) !== null;
  } catch {
    return false;
  }
}
