/**
 * The first look of every scene: its picture so small that it comes with the page.
 *
 * Run: node art/blur.mjs da-nang > features/city/da-nang/blurs.ts
 */
import { readFileSync, readdirSync } from "node:fs";
import { chromium } from "playwright";

const place = process.argv[2] ?? "da-nang";
const folder = `${import.meta.dirname}/../public`;
const browser = await chromium.launch();
const page = await browser.newPage();
const rows = [];
for (const file of readdirSync(folder).sort()) {
  const phase = file.match(`^${place}-([a-z]+)-whole\\.webp$`)?.[1];
  if (!phase) continue;
  const picture = readFileSync(`${folder}/${file}`).toString("base64");
  const small = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = "data:image/webp;base64," + source;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 14;
    const paper = canvas.getContext("2d");
    paper.imageSmoothingQuality = "high";
    paper.drawImage(image, 0, 0, 32, 14);
    return canvas.toDataURL("image/webp", 0.5);
  }, picture);
  rows.push(`  ${phase}:\n    "${small}",`);
}
await browser.close();
console.log(
  `/** Written by art/blur.mjs ${place}: do not edit. */\nexport const blurs = {\n${rows.join("\n")}\n};`,
);
