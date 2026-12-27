/**
 * Draws the beach in Nha Trang: Tran Phu looking south, the sea on the left, the
 * bay bends to the cape, Hon Tre behind the water and the city on the right.
 * Tram Huong Tower is white since 2023 and lit pink and gold in the evening; it
 * is drawn bigger than it is and the island nearer. One view for the whole day.
 *
 * The far point and the ground are those of features/city/scene/camera.ts.
 */
import { brush, defs, ground, leaves, n, p, smallPalm } from "./brush.mjs";
import { shore } from "../features/city/nha-trang/shore.ts";
import { COLOURS as TOWN } from "./da-nang.mjs";

/** What the town by the river has not: sand, foam, the island and the tower. */
const BEACH = {
  predawn: {
    sand: ["#4a4f7c", "#5c608b", "#7a7a9e", "#8f8aa8"],
    wet: ["#454b7c", 0.8],
    foam: ["#c9c5dc", 0.75],
    island: ["#4b5583", "#3c4675", "#7a6f8f"],
    tower: ["#b9b5cf", "#8d8bb0", "#41406c"],
    ripple: ["#454873", 0.3],
    lawn: ["#2f5a63", "#22464f"],
  },
  sunrise: {
    sand: ["#e6c6ad", "#eccdae", "#f3d7b2", "#f8dfbb"],
    wet: ["#c9a59f", 0.7],
    foam: ["#fff6e6", 0.95],
    island: ["#7f96a4", "#64809a", "#e0a48c"],
    tower: ["#fff6e6", "#d9adaa", "#8a6684"],
    ripple: ["#c69a86", 0.34],
    lawn: ["#7fae80", "#4f8a6d"],
  },
  day: {
    sand: ["#f3dfb4", "#f6e2b6", "#fae7bf", "#fdeecd"],
    wet: ["#d9bd8c", 0.75],
    foam: ["#fffaf0", 1],
    island: ["#3f9a72", "#1f7d68", "#eea67c"],
    tower: ["#fffdf6", "#bcd3d1", "#2f7f8e"],
    ripple: ["#d9b884", 0.42],
    lawn: ["#6db665", "#3f9a5c"],
  },
  late: {
    sand: ["#f0cf9b", "#f4d5a2", "#f8dcac", "#fbe4b9"],
    wet: ["#cfa679", 0.75],
    foam: ["#fff3da", 1],
    island: ["#7fa27c", "#4f8a78", "#eb9f74"],
    tower: ["#fff6e2", "#cdbfa8", "#5b7a86"],
    ripple: ["#cb9c68", 0.42],
    lawn: ["#8db75f", "#5b9a55"],
  },
  golden: {
    sand: ["#dba48d", "#e2ae90", "#ebba95", "#f2c69c"],
    wet: ["#b9827f", 0.75],
    foam: ["#ffe8c8", 0.95],
    island: ["#a8787f", "#8a6684", "#f09a72"],
    tower: ["#ffeccf", "#cf9290", "#7a5277"],
    ripple: ["#b77b72", 0.36],
    lawn: ["#a08f58", "#75804f"],
  },
  evening: {
    sand: ["#5b4f7d", "#6b5a86", "#846b8f", "#97799a"],
    wet: ["#463f72", 0.8],
    foam: ["#e8cfc4", 0.75],
    island: ["#7a6ca0", "#665c92", "#a87c98"],
    tower: ["#ffc4c0", "#e58fa6", "#ffd98e"],
    ripple: ["#4a4070", 0.34],
    lawn: ["#2f5f68", "#1d3f52"],
    spire: "#ffe3a0",
  },
  night: {
    sand: ["#262e57", "#2f3763", "#424a78", "#535a87"],
    wet: ["#1f2850", 0.8],
    foam: ["#a9b9d6", 0.55],
    island: ["#3b4a76", "#303e68", "#525c86"],
    tower: ["#d58fa2", "#9a688f", "#ffcf87"],
    ripple: ["#1e2650", 0.36],
    lawn: ["#174047", "#10283c"],
    spire: "#ffd98e",
  },
};
export const TIMES = Object.keys(BEACH);

/** A line on the ground beside the water, from near to far. */
const beside = (off, from = 690, to = 25000, steps = 56, high = 0) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const z = from * (to / from) ** (i / steps);
    const more = typeof off === "function" ? off(z) : off;
    return ground(shore(z) + more, high, z);
  });
/** The land behind the far sand rises a little towards the viewer. */
const land = (x) => 207.5 + 13 * Math.max(0, (x - 620) / 270) ** 1.7;

export function draw(time) {
  const c = { ...TOWN[time], ...BEACH[time] };
  const { out, random, pick, add, path, line, area, box, group, paint } =
    brush(11);
  const { frond } = leaves(path, random);
  const palm = (x, y, h) => smallPalm(path, frond, c.trees, x, y, h);

  // In the afternoon the sun is over the city, on the right.
  const west = time === "late" || time === "golden";
  // Before the day the light comes from the sea.
  if (c.dawn)
    add(
      '<g clip-path="url(#high)"><ellipse cx="470" cy="205" rx="300" ry="120" fill="url(#dawn)"/><ellipse cx="450" cy="206" rx="170" ry="64" fill="url(#dawn)"/></g>',
    );

  // The hills behind the city and the cape.
  paint(() => {
    path(
      "M584 209Q616 198 640 178Q662 146 690 122Q712 100 738 98Q768 84 800 96Q846 78 892 92V214H584Z",
      c.hills[0],
    );
    path(
      "M600 209Q634 196 656 176Q686 146 716 136Q748 120 786 130Q840 112 892 130V214H600Z",
      c.hills[1],
    );
    path(
      "M650 184Q676 150 704 126Q716 116 728 112Q716 132 696 148Q676 166 650 184Z",
      c.hills[2],
    );
  });

  // Hon Tre with its red rocks.
  paint(() => {
    path(
      "M424 209Q446 200 462 190Q482 172 506 168Q528 156 548 170Q566 176 580 188Q604 198 622 209Z",
      c.island[1],
    );
    path(
      "M452 209Q474 196 496 192Q520 178 544 190Q566 196 592 209Z",
      c.island[0],
    );
    path(
      "M436 209.5Q446 203 456 206Q466 200 476 205Q488 202 494 206Q520 203 536 206.5Q552 201 566 205.5Q584 204 604 209.5Z",
      c.island[2],
    );
  });

  // The sea.
  const water = [...beside(0), [400, 207], [380, 207], [380, 394]];
  group('mask="url(#shore)"', () => {
    group('clip-path="url(#sea)"', () => {
      paint(() =>
        area(
          [
            [380, 207],
            [700, 207],
            [760, 394],
            [380, 394],
          ],
          "url(#river)",
        ),
      );
      group('filter="url(#dry)" opacity=".5"', () =>
        area(
          [
            [380, 207],
            [700, 207],
            [760, 394],
            [380, 394],
          ],
          c.river[3],
        ),
      );
      group('filter="url(#rough)"', () => {
        for (const [x, y, l, w] of [
          [452, 262, 50, 3],
          [548, 246, 40, 2.4],
          [428, 296, 60, 3.6],
          [500, 316, 50, 3.4],
          [440, 346, 60, 4],
          [596, 230, 30, 1.6],
          [500, 230, 30, 1.6],
          [560, 284, 36, 2.6],
        ])
          path(
            `M${x} ${y}Q${n(x + l * 0.25)} ${n(y - l * 0.07)} ${n(x + l * 0.5)} ${y}T${x + l} ${y - 1}Q${n(x + l * 0.7)} ${n(y + l * 0.075)} ${n(x + l * 0.5)} ${n(y + w * 0.7)}Q${n(x + l * 0.25)} ${n(y - l * 0.03)} ${x} ${y}Z`,
            c.wave[0],
            `opacity="${c.wave[1]}"`,
          );
      });
      // The city in the water, or the light of the sky.
      for (let i = 0; i < 24; i++) {
        const t = random();
        const x = (c.dawn ? 440 : 540) + random() * 130 - t * 50;
        const l = (8 + random() * 18) * (1 - 0.3 * t);
        path(
          `M${n(x)} ${n(210 + t * 46)}h${n(l)}l-3 1.6h${n(7 - l)}Z`,
          pick(c.gleam),
          `opacity="${n((c.lit ? 0.8 : 0.6) - 0.45 * t)}"`,
        );
      }
    });
  });

  // The sand goes round the bay.
  paint(() => {
    area([...beside(0), [600, 208], [900, 207], [900, 394]], "url(#floor)");
  });
  // Where the last wave has been, and its foam.
  const wet = (z) => 34 + 9 * Math.sin(z / 95) + 5 * Math.sin(z / 41);
  group('filter="url(#hazy)"', () =>
    area(
      [...beside(-2), ...beside(wet).reverse()],
      c.wet[0],
      `opacity="${c.wet[1]}"`,
    ),
  );
  const foam = (z) => 4 + 6 * Math.sin(z / 95 + 0.6) + 3 * Math.sin(z / 37);
  group('filter="url(#rough)"', () => {
    area(
      [
        ...beside((z) => foam(z) - 13 - 4 * Math.sin(z / 60)),
        ...beside((z) => foam(z)).reverse(),
      ],
      c.foam[0],
      `opacity="${c.foam[1]}"`,
    );
    // The next waves are already near.
    for (const [off, from, to] of [
      [-64, 760, 1080],
      [-78, 1160, 1560],
      [-60, 1620, 2300],
    ]) {
      const bent = (z) => off + 12 * Math.sin(z / 150);
      const thick = (z) => 9 * Math.sin((Math.PI * (z - from)) / (to - from));
      area(
        [
          ...beside((z) => bent(z) - thick(z), from, to, 16),
          ...beside(bent, from, to, 16).reverse(),
        ],
        c.foam[0],
        `opacity="${n(c.foam[1] * 0.7)}"`,
      );
    }
  });

  // The wind has drawn on the dry sand.
  for (let i = 0; i < 46; i++) {
    const z = 700 * (4200 / 700) ** random();
    const x = shore(z) + 70 + random() * 460;
    const [px, py] = ground(x, 0, z);
    const l = ((26 + random() * 46) * 760) / z;
    if (px + l < 896)
      line(
        `M${n(px)} ${n(py)}q${n(l * 0.3)} ${n(-l * 0.07)} ${n(l * 0.5)} 0t${n(l * 0.5)} ${n(l * 0.02)}`,
        c.ripple[0],
        n(Math.max(0.6, (1.9 * 760) / z)),
        `stroke-linecap="round" stroke-opacity="${c.ripple[1]}"`,
      );
  }

  // The city along the bay: far and low on the left, near and high on the right.
  const houses = (list) =>
    paint(() => {
      for (const [x, w, h, k] of list) {
        const y = land(x + w / 2);
        const dim = x < 690;
        const wall = dim ? c.bank[k % 4] : c.houses[k % 3];
        box(x, y - h, w, h + 2, wall);
        if (!dim)
          box(
            west ? x + w * 0.86 : x,
            y - h,
            Math.max(2, w * 0.14),
            h + 2,
            c.edges[k % 2],
          );
        const [dx, dy, wide, high] = dim
          ? [4, 5, 2, 2]
          : [w > 26 ? 7.4 : 5.6, w > 26 ? 8.4 : 7, w > 26 ? 4.6 : 3.2, 4];
        for (let v = y - h + 4; v < y - 7; v += dy)
          for (
            let u = x + (dim ? 2 : west ? 3 : w * 0.14 + 3);
            u < x + w * (west && !dim ? 0.86 : 1) - wide - 1;
            u += dx
          ) {
            const colour = pick(dim ? [c.bankLight[0]] : c.windows[0]);
            if (random() < (dim ? c.bankLight[1] * 0.8 : c.windows[1]))
              box(u, v, wide, high, colour);
          }
      }
    });
  paint(() => {
    for (const [x, w, h] of [
      [655, 8, 40],
      [676, 9, 46],
      [724, 13, 62],
      [752, 14, 78],
      [800, 14, 96],
      [822, 12, 74],
      [858, 13, 104],
    ])
      box(x, land(x) - h, w, h, c.hills[2]);
  });
  houses([
    [596, 12, 8, 0],
    [610, 10, 15, 2],
    [622, 15, 10, 1],
    [639, 10, 24, 3],
    [651, 14, 17, 0],
    [667, 11, 33, 1],
    [680, 9, 20, 2],
    [738, 22, 58, 2],
    [762, 17, 38, 1],
    [781, 27, 86, 0],
    [810, 20, 52, 2],
    [832, 30, 112, 1],
    [864, 34, 78, 0],
  ]);

  // Tram Huong Tower: petals of a lotus round a bud.
  const [white, shaded, door] = c.tower;
  const place = [709, land(709) + 1.5];
  if (c.lit && !c.dawn)
    add(
      `<ellipse cx="${place[0]}" cy="${n(place[1] - 40)}" rx="58" ry="72" fill="url(#rosy)"/>`,
    );
  paint(() =>
    group(
      `transform="translate(${place.map(n).join(" ")}) scale(${west ? -0.92 : 0.92} .92)"`,
      () => {
        const lit = (d, fill, more = "") => path(d, fill, more);
        // The bud on the top.
        lit(
          "M0 -112Q1.4 -100 4.6 -92Q8 -82 5 -68H-5Q-8 -82 -4.6 -92Q-1.4 -100 0 -112Z",
          c.spire ?? white,
        );
        lit("M0 -112Q1.4 -100 4.6 -92Q8 -82 5 -68H1.6Q4 -86 0 -112Z", shaded);
        // Small petals under it.
        lit(
          "M-12 -44Q-17 -64 -9.6 -80Q-5 -74 -4 -68Q-2.6 -80 0 -86Q2.6 -80 4 -68Q5 -74 9.6 -80Q17 -64 12 -44Z",
          white,
        );
        lit("M4 -68Q5 -74 9.6 -80Q17 -64 12 -44H4.6Q8 -56 4 -68Z", shaded);
        line("M-7 -62V-48M0 -66V-48M7 -62V-48", door, 1.6, 'opacity=".6"');
        // The side petals open like a flower.
        lit("M-6 0Q-24 -2 -27 -24Q-28 -46 -18 -64Q-6 -48 -3 -20Z", white);
        lit("M6 0Q24 -2 27 -24Q28 -46 18 -64Q6 -48 3 -20Z", shaded);
        lit("M-21 -1Q-24 -20 -18.4 -38Q-12 -22 -12 -1Z", door);
        lit("M21 -1Q24 -20 18.4 -38Q12 -22 12 -1Z", door);
        // The front one with the door.
        lit("M-13 0Q-20 -30 0 -64Q20 -30 13 0Z", shaded);
        lit("M-13 0Q-20 -30 0 -64Q10 -34 5 0Z", white);
        lit("M-6 0Q-8.6 -20 0 -38Q8.6 -20 6 0Z", door);
        box(-27, -2.6, 54, 4.4, shaded);
      },
    ),
  );

  // Palms between the city and the sand.
  paint(() => {
    let x = 604;
    for (let gap = 8; x < 892; gap *= 1.16, x += gap)
      if (Math.abs(x - 709) > 15)
        palm(x, land(x) + 2.4, 9 + (x - 600) * 0.115 + random() * 3);
    // A green edge hides where they grow.
    path(
      `M596 ${n(land(596) + 1)}Q700 ${n(land(700) - 2)} 892 ${n(land(892) - 5)}V${n(land(892) + 4)}Q760 ${n(land(760) + 3.4)} 596 ${n(land(596) + 2)}Z`,
      c.trees[0],
    );
  });

  // The park above the beach: grass behind a low step.
  const step = (x, h, from = 1040, to = 9000) => [
    ground(x, h, from),
    ground(x, h, to),
  ];
  paint(() => {
    area([...step(150, 12), [900, 214], [900, 330]], c.lawn[0]);
    area([...step(235, 12), [900, 214], [900, 300]], c.lawn[1]);
  });
  group('filter="url(#rough)"', () => {
    area([...step(150, 0), ...step(150, 13).reverse()], c.curb[0]);
    area([...step(150, 13), ...step(158, 13).reverse()], c.curb[1]);
  });
  paint(() => {
    for (const z of [5200, 3700, 2700]) {
      const [x, y] = ground(196, 12, z);
      palm(x, y, (262 * 760) / z);
    }
  });

  // The lamps of the park shine on the sand.
  for (const z of [3300, 2250, 1600]) {
    const s = 760 / z;
    const [x, y] = ground(142, 10, z);
    const h = 208 * s;
    const [gx, gy] = [x - 20 * s, y - h + 9 * s];
    const weak = c.lamps ? ` opacity="${c.lamps}"` : "";
    if (c.lit)
      add(
        `<ellipse cx="${n(x - 150 * s)}" cy="${n(y + 16 * s)}" rx="${n(290 * s)}" ry="${n(82 * s)}" fill="url(#pool)" opacity="${n(0.62 * (c.lamps ?? 1))}"/>`,
        `<circle cx="${n(gx)}" cy="${n(gy)}" r="${n(84 * s)}" fill="url(#lamp)"${weak}/>`,
      );
    group('filter="url(#rough)"', () => {
      line(
        `M${p([x, y])}V${n(y - h + 14 * s)}Q${p([x, y - h])} ${p([x - 13 * s, y - h])}H${n(x - 20 * s)}`,
        c.lamp,
        n(Math.max(1, 5.4 * s)),
      );
      path(
        `M${p([gx - 10 * s, gy - 8 * s])}h${n(20 * s)}l${n(-3 * s)} ${n(10 * s)}h${n(-14 * s)}Z`,
        c.lit ? "#fff0c0" : "#fff8e4",
        c.lit ? "" : `stroke="${c.lamp}" stroke-width="${n(1.4 * s)}"`,
      );
    });
  }

  // The big palm in the corner, with coconuts.
  paint(() => {
    path("M892 384V240Q886 120 848 40L861 33Q892 88 902 170V384Z", c.trunk[0]);
    line(
      "M859 46Q880 86 890 140M874 92l9 -4M881 116l8 -3M886 142l7 -2",
      c.trunk[1],
      2.4,
    );
    for (const [a, l, b, w] of [
      [-176, 156, -58, 40],
      [-152, 158, -76, 42],
      [-206, 126, -44, 36],
      [-122, 88, -40, 28],
      [-60, 70, 70, 24],
      [-226, 104, -26, 30],
    ])
      frond([854, 34], a, l, b, w, c.palm.slice(0, 2), 19);
    for (const [x, y, r] of [
      [846, 47, 6.6],
      [857, 50, 6.2],
      [851, 55, 5.6],
    ])
      add(
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.trunk[1]}"/><circle cx="${x - 1.8}" cy="${y - 2}" r="${n(r * 0.42)}" fill="${c.palm[3]}"/>`,
      );
    frond([854, 34], -192, 132, -58, 27, c.palm.slice(2), 17);
  });

  // Hibiscus in front of everyone who passes behind it.
  const start = out.length;
  paint(() => {
    const [deep, dark, mid, low, vein] = c.bush;
    path("M896 392H756Q786 366 826 360Q862 340 896 336Z", deep);
    path("M880 388Q846 330 796 318Q812 350 856 390Z", dark);
    path("M896 372Q884 310 846 284Q850 330 884 378Z", low);
    path("M892 392Q832 350 764 366Q808 384 846 392Z", mid);
    path("M900 340Q892 304 874 288Q868 320 892 350Z", mid);
    path("M846 392Q800 382 752 392Z", low);
    line(
      "M796 318Q836 348 866 388M846 284Q868 326 888 372M764 366Q820 368 876 390",
      vein,
      1.3,
    );
    for (const [x, y, r, a] of [
      [868, 322, 1, -14],
      [820, 362, 0.86, 24],
    ])
      group(`transform="translate(${x} ${y}) rotate(${a}) scale(${r})"`, () => {
        for (let i = 0; i < 5; i++)
          path(
            "M0 0Q-10 -7 -8.4 -17Q-3 -21.6 1 -18.4Q7.6 -20.6 10 -13Q8.4 -5 0 0Z",
            c.flower[(i + 1) % 2],
            `transform="rotate(${i * 72})"`,
          );
        line("M0 0Q5 -7 12 -9", c.flower[2], 2);
        add(
          `<circle cx="13" cy="-9.5" r="1.8" fill="${c.flower[2]}"/><circle r="3" fill="#a93f22"/>`,
        );
      });
  });
  const front = out.slice(start);

  const sky = [];
  for (let i = 0; i < (c.stars ?? 0); i++)
    sky.push(
      `<circle cx="${n(450 + random() * 300)}" cy="${n(10 + random() * 104)}" r="${n(0.7 + random() * 0.8)}" fill="#ffeec9" opacity="${n(0.45 + random() * 0.45)}"/>`,
    );

  const own = `<defs><clipPath id="high"><path d="M0 0H880V208H0Z"/></clipPath><clipPath id="sea"><path d="M${water.map(p).join("L")}Z"/></clipPath><radialGradient id="rosy"><stop offset="0" stop-color="#ff9fb0" stop-opacity=".6"/><stop offset=".5" stop-color="#ffb58a" stop-opacity=".22"/><stop offset="1" stop-color="#ffb58a" stop-opacity="0"/></radialGradient></defs>`;
  const wrap = (inner) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 384" fill="none">${defs({ ...c, floor: c.sand })}${own}${inner}</svg>`;
  return {
    svg: wrap(sky.join("") + `<g mask="url(#left)">${out.join("")}</g>`),
    // On a phone no text lies beside the scene, so it goes to the very edge.
    whole: wrap(
      sky.join("") +
        out
          .join("")
          .replaceAll('mask="url(#shore)"', 'clip-path="url(#water)"'),
    ),
    front: wrap(front.join("")),
  };
}
