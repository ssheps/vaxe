/**
 * Looks at a scene the way the guest gets it: in the browser, at any moment.
 *
 *   node art/watch.mjs check [night]          what a body cannot do
 *   node art/watch.mjs film night 1280 46,46.2,46.4 [760,250,260,220] [4]
 *                                              a storyboard in art/film
 *
 * The moments are seconds of the loop; 46..48/0.1 is a row of them. The clip is
 * in points of the card, "-" takes the whole card, the last number is columns.
 */
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { check, told } from "./anatomy.mjs";

export const SCENES = {
  evening: { hour: "19:30" },
  day: { hour: "10:00" },
  predawn: {
    hour: "05:48",
    held: ["lead", "far", "near", "guest"].map((who) => [
      `.${who} .right`,
      `.${who} .fan`,
    ]),
  },
  sunrise: { hour: "06:25", runs: ["runner"] },
  late: { hour: "16:00" },
  // The last half an hour goes by the clock: 25, 15 and 5 minutes before sunset.
  golden: { hour: "16:57" },
  golden2: { hour: "17:07", name: "golden", part: 1 },
  golden3: { hour: "17:17", name: "golden", part: 2 },
  // Nha Trang.
  bathing: { city: "nha-trang", hour: "06:10", name: "sunrise" },
  mermaid: { city: "nha-trang", hour: "10:00", name: "day" },
  crossfit: { city: "nha-trang", hour: "02:00", name: "night" },
  volley: {
    city: "nha-trang",
    hour: "16:00",
    name: "late",
    runs: ["girl", "mate", "lone", "hero"],
  },
  meeting: {
    city: "nha-trang",
    hour: "17:10",
    name: "golden",
    works: ["hero"],
  },
  charades: {
    city: "nha-trang",
    hour: "19:30",
    name: "evening",
    works: ["hero", "she"],
    runs: ["tea", "hero", "she", "he", "five"],
  },
  warmup: {
    city: "nha-trang",
    hour: "05:45",
    name: "predawn",
    runs: ["tea", "she", "five", "hero"],
  },
  // What the hands may not let go of.
  night: {
    hour: "02:00",
    works: ["sweeper"],
    held: [
      [".sweeps .left, .sweeps .right", ".sweeps .handle"],
      [".away .left, .away .right", ".away .handle"],
      [".idles .left", ".idles .handle"],
    ],
  },
};
const CITIES = {
  "da-nang": { label: "Дананг · Вьетнам", look: (name) => name },
  "nha-trang": {
    label: "Нячанг · Вьетнам",
    look: (name) => `nha-trang-${name}`,
  },
};
const ORIGIN = process.env.STAND ?? "http://localhost:8080/";
export const launch = () =>
  chromium.launch({
    args: ["--host-resolver-rules=MAP localhost:8080 nginx:80"],
  });

/** The scene in its city, stopped. */
export async function visit(browser, scene, width = 1280) {
  const { city = "da-nang", name = scene } = SCENES[scene];
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    deviceScaleFactor: width < 700 ? 2 : 1.5,
  });
  const now = `2026-12-23T${SCENES[scene].hour}:00+07:00`;
  await page.clock.setFixedTime(new Date(now));
  await page.goto(ORIGIN);
  await page
    .locator(".picker select")
    .selectOption({ label: CITIES[city].label });
  await page
    .locator(`.living.${CITIES[city].look(name)}[data-ready]`)
    .waitFor();
  await page.locator(".brand-intro").waitFor({ state: "hidden" });
  await page.waitForTimeout(900);
  const { loop, from } = await page.evaluate(() => {
    const css = getComputedStyle(document.querySelector(".living"));
    const read = (name) => parseFloat(css.getPropertyValue(name));
    return { loop: read("--loop"), from: -read("--from") };
  });
  return { page, loop, from };
}

/** Every movement of the page at one moment of the loop. */
const seek = (ms) =>
  document
    .querySelector(".living")
    .getAnimations({ subtree: true })
    .forEach((one) => {
      one.pause();
      one.currentTime = ms;
    });
const clock = (t, { loop, from }) => ((t - from + loop) % loop) * 1000;

/** Joints, feet and places of everyone, twenty times a second. */
export async function sample(browser, scene) {
  const { city = "da-nang", name = scene, part = 0 } = SCENES[scene];
  const path = await import(`../features/city/${city}/${name}-path.ts`);
  const actors = path.actors ?? path.casts[part];
  const { page, loop, from } = await visit(browser, scene);
  const step = 0.05;
  const times = Array.from({ length: Math.floor(loop / step) }, (_, n) => ({
    t: n * step,
    ms: clock(n * step, { loop, from }),
  }));
  const result = await page.evaluate(measure, {
    times,
    held: SCENES[scene].held ?? [],
  });
  await page.close();
  for (const row of result.rows) {
    row.lit = {};
    row.stands = {};
    for (const { selector, light, stands } of actors) {
      const name = selector.slice(1);
      row.lit[name] = light(row.t);
      row.stands[name] = stands?.(row.t) ?? false;
    }
  }
  return {
    ...result,
    step,
    loop,
    works: SCENES[scene].works,
    runs: SCENES[scene].runs,
    plays: path.plays,
  };
}

/** Runs in the page. */
function measure({ times, held }) {
  const root = document.querySelector(".living");
  // Who stands now would stand all the time.
  root
    .querySelectorAll("[data-stands]")
    .forEach((one) => one.removeAttribute("data-stands"));
  const moving = root.getAnimations({ subtree: true });
  moving.forEach((one) => one.pause());
  const all = (selector) => [...root.querySelectorAll(selector)];
  const own = (el) => new DOMMatrix(getComputedStyle(el).transform);
  const seen = (el) => {
    let o = 1;
    for (let e = el; e && e !== root; e = e.parentElement)
      o *= +getComputedStyle(e).opacity;
    return o;
  };
  const turned = ({ a, b }) => (Math.atan2(b, a) * 180) / Math.PI;
  /** How far the upright of a thing leans, also of a mirrored one. */
  const leans = ({ c, d }) => (Math.atan2(-c, d) * 180) / Math.PI;
  const inside = (outer, inner) =>
    outer.getScreenCTM().inverse().multiply(inner.getScreenCTM());
  const company = (el) =>
    el.closest(".company")?.classList[2] ??
    el.closest(".first, .second")?.classList[0];

  const arms = all(".friend .hand").map((hand) => {
    const arm = hand.parentElement.parentElement;
    const tool = held.find(([hands]) => arm.matches(hands))?.[1];
    const friend = hand.closest(".friend");
    // Someone who turns has two bodies, each with its own arms.
    let whole = arm.parentElement;
    while (!whole.querySelector(".coat")) whole = whole.parentElement;
    const body = whole.querySelector(".coat");
    return {
      hand,
      arm,
      friend,
      body,
      palm: hand.querySelector(".palm"),
      cup: hand.querySelector(".cup"),
      // From the side the shoulder is in the middle of the body.
      joint: arm.closest(".turns") ? 1 : 9.6,
      tool: tool && root.querySelector(`${tool} path`),
    };
  });
  const legs = all(".friend .leg");
  const pets = all(".cat-body").filter((cat) => !cat.closest(".cat-cast"));
  const companies = all(".company");
  const sinks = all(".friend .sinks");
  const away = (point, path) => {
    const m = path.getScreenCTM();
    const [a, b] = [0, path.getTotalLength()].map((at) =>
      path.getPointAtLength(at).matrixTransform(m),
    );
    const d = { x: b.x - a.x, y: b.y - a.y };
    const k =
      ((point.x - a.x) * d.x + (point.y - a.y) * d.y) / (d.x ** 2 + d.y ** 2);
    const near = Math.min(1, Math.max(0, k));
    return Math.hypot(point.x - a.x - near * d.x, point.y - a.y - near * d.y);
  };

  const rows = times.map(({ t, ms }) => {
    for (const one of moving) one.currentTime = ms;
    return {
      t,
      arms: arms.map(({ hand, arm, friend, body, palm, cup, tool, joint }) => {
        const upper = own(arm);
        const length = Math.hypot(upper.c, upper.d);
        // The forearm without what the upper arm does to its length.
        const lower = new DOMMatrix([1, 0, 0, length, 0, 0]).multiply(
          own(hand),
        );
        const shoulder = inside(body, arm.parentElement);
        const middle = new DOMPoint(0, 16.5);
        const p = middle.matrixTransform(inside(friend, palm));
        const { a, b } = friend.getScreenCTM();
        return {
          seen: seen(hand),
          upper: turned(upper),
          fore: turned(lower),
          bones: [length, Math.hypot(lower.c, lower.d)],
          shoulder: Math.hypot(Math.abs(shoulder.e) - joint, shoulder.f + 71),
          palm: { x: p.x, y: p.y },
          cup: cup && { seen: seen(cup), tilt: leans(inside(friend, cup)) },
          held: tool
            ? away(middle.matrixTransform(palm.getScreenCTM()), tool) /
              Math.hypot(a, b)
            : 0,
        };
      }),
      legs: legs.map((leg) => ({ seen: seen(leg), bent: own(leg).d })),
      companies: companies.map((one) => {
        const { a, e } = own(one);
        return { size: a, shift: (100 * e) / one.offsetWidth };
      }),
      sinks: sinks.map((one) => own(one).f),
      pets: pets.map((pet) => {
        // Where it is, in units of its own body: the distance does not matter.
        const { a, b, e, f } = inside(
          root.querySelector("svg"),
          pet.parentElement,
        );
        const size = Math.hypot(a, b);
        // From the hip to the foot, however the leg is bent.
        const [upper, lower] = [".haunch", ".shank"].map((part) =>
          turned(own(pet.querySelector(part))),
        );
        const paw = upper + lower / 2;
        const drawn = e > -20 && e < 900 && f > 0 && f < 420;
        return { seen: drawn ? seen(pet) : 0, size, x: e, y: f, paw };
      }),
    };
  });
  return {
    names: {
      arms: arms.map(({ arm }) => ({
        company: company(arm),
        who: `${company(arm)} .${[...arm.classList].join(".")}`,
        side: Math.sign(own(arm.parentElement).e),
      })),
      legs: legs.map((leg) => ({ company: company(leg) })),
      companies: companies.map((one) => company(one)),
      sinks: sinks.map((one) => ({ who: `${company(one)} .sinks` })),
      pets: pets.map((one) => ({ who: one.classList[1] ?? "pet" })),
    },
    rows,
  };
}

const moments = (list) =>
  list.split(",").flatMap((one) => {
    const row = /^([\d.]+)\.\.([\d.]+)\/([\d.]+)$/.exec(one);
    if (!row) return [+one];
    const [from, to, step] = row.slice(1).map(Number);
    const count = Math.floor((to - from) / step + 1e-6) + 1;
    return Array.from(
      { length: count },
      (_, n) => +(from + n * step).toFixed(2),
    );
  });

async function film(browser, scene, width, list, clip = "-", columns = "3") {
  const { page, loop, from } = await visit(browser, scene, +width);
  const card = await page.locator(".geo-plan").boundingBox();
  const [x, y, w, h] =
    clip === "-"
      ? [0, 0, card.width, card.height]
      : clip.split(",").map(Number);
  const shots = [];
  for (const t of moments(list)) {
    await page.evaluate(seek, clock(t, { loop, from }));
    // Light is set four times a second.
    await page.waitForTimeout(330);
    const shot = await page.screenshot({
      clip: { x: card.x + x, y: card.y + y, width: w, height: h },
    });
    shots.push(
      `<div><img src="data:image/png;base64,${shot.toString("base64")}"><b>${t}</b></div>`,
    );
  }
  const board = await browser.newPage({
    viewport: { width: 1500, height: 700 },
  });
  await board.setContent(`<style>
    body { margin: 0; display: grid; grid-template-columns: repeat(${columns}, 1fr); gap: 4px; align-content: start; font: 12px sans-serif }
    div { position: relative } img { width: 100%; display: block }
    b { position: absolute; left: 4px; top: 2px; background: #fff }
  </style>${shots.join("")}`);
  const to = fileURLToPath(new URL("./film/", import.meta.url));
  mkdirSync(to, { recursive: true });
  await board.screenshot({
    path: `${to}${scene}-${width}.png`,
    fullPage: true,
  });
  console.log(`art/film/${scene}-${width}.png`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, scene, ...more] = process.argv.slice(2);
  const browser = await launch();
  try {
    if (what === "film") await film(browser, scene, ...more);
    else
      for (const name of scene ? [scene] : Object.keys(SCENES)) {
        const found = check(await sample(browser, name));
        console.log(`${name}: ${found.length || "nothing"} found`);
        for (const one of found) console.log("  " + told(one));
        if (found.length) process.exitCode = 1;
      }
  } finally {
    await browser.close();
  }
}
