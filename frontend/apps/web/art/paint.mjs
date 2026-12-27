/**
 * Turns the drawing of a place, art/<city>.mjs, into pictures for the site:
 * public/<city>-<time>.webp, the same for a phone and its corner bush.
 *
 * Run: node art/paint.mjs <city> [time ...] [--to folder]
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const SCALE = 2;
/** The parts in front of people are small pieces of the same picture. */
export const PIECES = {
  front: { x: 740, y: 280, width: 140, height: 104 },
};

const [city, ...words] = process.argv.slice(2);
const { TIMES, draw } = await import(`./${city}.mjs`);
const at = words.indexOf("--to");
const folder =
  at < 0 ? `${import.meta.dirname}/../public` : words.splice(at, 2)[1];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const time of words.length ? words : TIMES) {
  const { svg, whole, front } = draw(time);
  await save(svg, { x: 0, y: 0, width: 880, height: 384 }, time);
  await save(whole, { x: 0, y: 0, width: 880, height: 384 }, `${time}-whole`);
  await save(front, PIECES.front, `${time}-front`);
}
await browser.close();

async function save(svg, box, name) {
  const url = await page.evaluate(
    async ([source, { x, y, width, height }, scale]) => {
      const image = new Image();
      image.src =
        "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(
          source.replace(
            "<svg ",
            `<svg width="${880 * scale}" height="${384 * scale}" `,
          ),
        );
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      canvas.getContext("2d").drawImage(image, -x * scale, -y * scale);
      return canvas.toDataURL("image/webp", 0.74);
    },
    [svg, box, SCALE],
  );
  const bytes = Buffer.from(url.split(",")[1], "base64");
  writeFileSync(`${folder}/${city}-${name}.webp`, bytes);
  console.log(`${name} ${Math.round(bytes.length / 1024)} KB`);
}
