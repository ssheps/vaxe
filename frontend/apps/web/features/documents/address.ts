/** Where vaxe-doc lives after it moves out. Links to documents keep working. */
export function externalAddress(setting: string | undefined, id: unknown) {
  if (!setting) return null;
  const address = new URL("/admin/docs", setting);
  if (!["http:", "https:"].includes(address.protocol))
    throw new Error("VAXE_DOC_URL must be an HTTP address");
  if (typeof id === "string") address.searchParams.set("id", id);
  return address.href;
}
