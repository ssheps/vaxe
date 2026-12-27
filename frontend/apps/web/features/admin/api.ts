import { parseCities, parseCityConfig } from "./model";

const base = "/api/admin/v1";

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number) {
    super("HTTP " + status);
    this.status = status;
  }
}

async function send(path: string, init: RequestInit = {}): Promise<unknown> {
  const timeout = AbortSignal.timeout(15000);
  const response = await fetch(base + path, {
    ...init,
    cache: "no-store",
    signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}

export const listCities = async (signal: AbortSignal) =>
  parseCities(await send("/cities", { signal }));

export const getCityConfig = async (slug: string, signal: AbortSignal) =>
  parseCityConfig(
    await send(`/cities/${encodeURIComponent(slug)}/config`, { signal }),
  );

export async function signIn(token: string) {
  await send("/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
}
