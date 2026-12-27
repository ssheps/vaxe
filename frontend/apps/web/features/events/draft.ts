import { uuid } from "./model.ts";

/** Everything typed before the sign-in. It waits in this browser while the guest visits the provider. */
export type Draft = {
  slug: string;
  requestId: string;
  kind: string;
  title: string;
  about: string;
  date: string;
  /** Minutes since the midnight of the city. */
  at: number;
  place: string;
  lat: number | null;
  lng: number | null;
  picture: string;
  /** A small JPEG as a data URL. */
  photo: string | null;
  withPhoto: boolean;
  approve: boolean;
};
export const draftKey = "vaxe.draft.v1";
export const noDraft: Draft | null = null;

export function newDraft(
  start: Pick<Draft, "slug" | "kind" | "title" | "date" | "at" | "picture">,
): Draft {
  return {
    ...start,
    requestId: uuid(),
    about: "",
    place: "",
    lat: null,
    lng: null,
    photo: null,
    withPhoto: false,
    approve: false,
  };
}

export function parseDraft(raw: string | null): Draft | null {
  if (raw === null) return null;
  const v = JSON.parse(raw) as Record<string, unknown> | null;
  if (v === null) return null;
  const text = (key: string, shape = /^[\s\S]{0,500}$/) => {
    const found = v[key];
    if (typeof found !== "string" || !shape.test(found))
      throw new TypeError("Invalid draft");
    return found;
  };
  const point = (key: string) =>
    typeof v[key] === "number" ? (v[key] as number) : null;
  if (typeof v.at !== "number" || !(v.at >= 0 && v.at < 1440))
    throw new TypeError("Invalid draft");
  return {
    slug: text("slug"),
    requestId: text("requestId", /^[0-9a-f-]{36}$/),
    kind: text("kind"),
    title: text("title"),
    about: text("about"),
    date: text("date", /^\d{4}-\d\d-\d\d$/),
    at: v.at,
    place: text("place"),
    lat: point("lat"),
    lng: point("lng"),
    picture: text("picture"),
    photo:
      typeof v.photo === "string" && v.photo.startsWith("data:image/jpeg;")
        ? v.photo
        : null,
    withPhoto: v.withPhoto === true,
    approve: v.approve === true,
  };
}

/** What the guest wanted when they were asked to sign in. */
export type Wish =
  { want: "create"; slug: string } | { want: "join" | "talk"; event: string };
const wishKey = "vaxe.wish.v1";
export function rememberWish(wish: Wish) {
  try {
    sessionStorage.setItem(wishKey, JSON.stringify(wish));
  } catch {
    // Without a storage the person repeats the click after the sign-in.
  }
}
export function peekWish(): Wish | null {
  try {
    return JSON.parse(sessionStorage.getItem(wishKey) ?? "null") as Wish | null;
  } catch {
    return null;
  }
}
export function forgetWish() {
  try {
    sessionStorage.removeItem(wishKey);
  } catch {
    // Nothing was kept.
  }
}

/** Likes of a guest wait here for the sign-in. */
export const likesKey = "vaxe.likes.v1";
export const noLikes: string[] = [];
export function parseLikes(raw: string | null): string[] {
  const v: unknown = JSON.parse(raw ?? "[]");
  if (!Array.isArray(v)) throw new TypeError("Invalid likes");
  return v.filter((id) => typeof id === "string").slice(0, 100);
}
