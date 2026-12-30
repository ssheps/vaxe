import type { Locale } from "../../i18n/messages";
import {
  parseCity,
  parseMe,
  parsePost,
  type Consent,
  type EventPost,
  type Way,
} from "./model";
import type { Draft } from "./draft";
import { clockText } from "../city/sun-model";
import type { Place, Spot } from "./city-map";
import { parsePointName, parseSpots } from "./model";

/** The reason is a code from the server; "offline" means there was no answer. */
export class Refused extends Error {
  constructor(readonly reason: string) {
    super(reason);
  }
}
export const reasonOf = (error: unknown) =>
  error instanceof Refused ? error.reason : "offline";

async function call(
  method: string,
  path: string,
  body?: unknown,
): Promise<unknown> {
  const jpeg = body instanceof Blob;
  const response = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(jpeg ? 60000 : 15000),
    ...(body === undefined
      ? {}
      : {
          headers: { "Content-Type": jpeg ? "image/jpeg" : "application/json" },
          body: jpeg ? body : JSON.stringify(body),
        }),
  });
  const answer: unknown = await response.json().catch(() => null);
  if (response.ok) return answer;
  const code =
    answer && typeof answer === "object" && "code" in answer
      ? answer.code
      : null;
  throw new Refused(
    response.status === 429 && typeof code !== "string"
      ? "too_many"
      : typeof code === "string"
        ? code
        : "offline",
  );
}

export const loadMe = async () => parseMe(await call("GET", "v2/me"));
export const rename = async (name: string) =>
  parseMe(await call("PATCH", "v2/me", { name }));
export const acceptDocuments = async (locale: Locale, consents: Consent[]) =>
  parseMe(await call("PUT", "v2/me/consents", { locale, consents }));
export const signOut = () => call("DELETE", "v2/session");
export const sendCode = (locale: Locale, email: string) =>
  call("POST", `v2/${locale}/auth/email`, { email });
export const confirmCode = (locale: Locale, email: string, code: string) =>
  call("POST", `v2/${locale}/auth/email/confirm`, { email, code });
/** Leaves the site for the provider and comes back to returnTo. */
export async function leaveFor(provider: "google" | "apple", returnTo: string) {
  const answer = (await call("POST", `v2/auth/${provider}/start`, {
    returnTo,
  })) as { url: string };
  location.assign(answer.url);
}
export async function finishSignIn(
  locale: Locale,
  code: string,
  state: string,
) {
  const answer = (await call("POST", `v2/${locale}/auth/callback`, {
    code,
    state,
  })) as { returnTo: string | null };
  return answer.returnTo && /^\/(?![/\\])/.test(answer.returnTo)
    ? answer.returnTo
    : "/";
}

export const loadCity = async (locale: Locale, slug: string) =>
  parseCity(await call("GET", `v2/${locale}/cities/${slug}/events`));

async function upload(dataUrl: string) {
  const photo = await (await fetch(dataUrl)).blob();
  return ((await call("POST", "v2/photos", photo)) as { id: string }).id;
}

export async function createEvent(locale: Locale, draft: Draft) {
  const photo =
    draft.photo && draft.withPhoto ? await upload(draft.photo) : null;
  return parsePost(
    await call("POST", `v2/${locale}/cities/${draft.slug}/events`, {
      requestId: draft.requestId,
      kind: draft.kind,
      title: draft.title,
      about: draft.about,
      date: draft.date,
      time: clockText(draft.at),
      place: draft.place,
      lat: draft.lat,
      lng: draft.lng,
      picture: draft.picture,
      photo,
      approve: draft.approve,
    }),
  );
}

export function eventApi(locale: Locale, id: string) {
  const send = async (method: string, path: string, body?: unknown) =>
    parsePost(await call(method, `v2/${locale}/events/${id}${path}`, body));
  return {
    load: () => send("GET", ""),
    join: () => send("PUT", "/participation"),
    leave: () => send("DELETE", "/participation"),
    like: (on: boolean) => send(on ? "PUT" : "DELETE", "/like"),
    comment: (text: string) => send("POST", "/comments", { text }),
    answer: (person: string, yes: boolean) =>
      send("PUT", "/requests/" + person, { yes }),
    met: (yes: boolean) => send("PUT", "/meeting", { yes }),
    cancel: () => send("POST", "/cancel"),
    how: async (kind: Way, value: string, photo: string | null) =>
      send("PUT", "/how", {
        kind,
        value,
        photo: photo === null ? null : await upload(photo),
      }),
    report: (reason: string) =>
      call("POST", `v2/${locale}/events/${id}/reports`, { reason }),
  };
}
export type EventAction = (
  api: ReturnType<typeof eventApi>,
) => Promise<EventPost>;

// ---- the demo

export type Letter = {
  id: string;
  email: string;
  subject: string;
  body: string;
  eventId: string | null;
  at: string;
};
export const loadLetters = async () =>
  ((await call("GET", "demo/letters")) as { letters: Letter[] }).letters;
export const rewind = (id: string) => call("POST", `demo/events/${id}/rewind`);
export type Person = { id: string; name: string; email: string };
export const loadPeople = async (provider: string) =>
  ((await call("GET", `demo/${provider}/accounts`)) as { accounts: Person[] })
    .accounts;
export const consent = async (
  provider: string,
  body: { state: string; account: string | null; hideEmail: boolean },
) =>
  ((await call("POST", `demo/${provider}/consent`, body)) as { url: string })
    .url;

export const findPlaces = async (
  locale: Locale,
  city: string,
  text: string,
): Promise<Spot[]> =>
  parseSpots(
    await call("POST", `v2/${locale}/cities/${city}/places/search`, { text }),
  );
export const namePoint = async (locale: Locale, city: string, at: Place) =>
  parsePointName(
    await call("POST", `v2/${locale}/cities/${city}/places/name`, at),
  );
