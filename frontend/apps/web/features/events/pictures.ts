/** The codes are known to the server: Service/Events/CreateEvent.php. */
export type Look = { src: string; fit: "cut" | "view" | "photo"; bg: string };
const drawn: Record<string, string> = {
  coffee: "#fbe0ca",
  pho: "#cfece3",
  banhmi: "#fbe3a4",
  dice: "#cfece3",
  cards: "#e5e1fb",
  tower: "#fbe0ca",
};
const views: Record<string, string> = {
  sunrise: "#fbe0ca",
  day: "#cfece3",
  golden: "#fbe3a4",
  evening: "#e5e1fb",
  night: "#22385a",
};
/** Cities whose parts of the day are painted. */
const painted = ["da-nang"];

export function lookOf(
  picture: string,
  city: string,
  photo: string | null = null,
): Look {
  if (photo) return { src: photo, fit: "photo", bg: "#f1f0ea" };
  const view = views[picture];
  if (view)
    return painted.includes(city)
      ? { src: `/${city}-${picture}.webp`, fit: "view", bg: view }
      : {
          src:
            picture === "night" || picture === "evening"
              ? "/sketchbook-night.svg"
              : "/sketchbook-day.svg",
          fit: "view",
          bg: view,
        };
  const code = drawn[picture] ? picture : "coffee";
  return { src: `/${code}.webp`, fit: "cut", bg: drawn[code] ?? "#fbe0ca" };
}

/** Three ready pictures for every idea. The first one is chosen from the start. */
const sets: Record<string, string[]> = {
  coffee: ["coffee", "pho", "banhmi"],
  games: ["dice", "cards", "tower"],
  dawn: ["sunrise", "day", "night"],
  yoga: ["sunrise", "day", "golden"],
  sit: ["evening", "golden", "night"],
};
export const picturesFor = (kind: string) =>
  sets[kind] ?? ["day", "golden", "evening"];

export type PhotoTrouble = "photoType" | "photoSize" | "photoBroken";
/** Makes the photo small. Drawing it again also drops the place where it was taken. */
export async function shrink(
  file: File,
): Promise<{ photo: string } | { trouble: PhotoTrouble }> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type))
    return { trouble: "photoType" };
  if (file.size > 15 * 1024 * 1024) return { trouble: "photoSize" };
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const brush = canvas.getContext("2d");
    if (!brush) return { trouble: "photoBroken" };
    brush.fillStyle = "#fff";
    brush.fillRect(0, 0, canvas.width, canvas.height);
    brush.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { photo: canvas.toDataURL("image/jpeg", 0.82) };
  } catch {
    return { trouble: "photoBroken" };
  }
}
