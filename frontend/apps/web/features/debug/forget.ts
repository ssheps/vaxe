import { keep } from "../city/kept-city";

/** Clears what the site keeps in this browser, so the first visit can be repeated. */
export function forget() {
  for (const storage of [localStorage, sessionStorage])
    for (const key of Object.keys(storage))
      if (key.startsWith("vaxe.")) storage.removeItem(key);
  keep(null);
  location.reload();
}
