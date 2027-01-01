/**
 * Writes a crab that trains as keyframes: how high it is, how low the shell lies,
 * where the claws and the legs of each side are. See the poses in art/crossfit.mjs.
 */
import { follow, frames, moved, round, turned } from "./keyframes.mjs";

/** `own(t)` is the pose: dip, hop, lean, left, right, liftLeft, liftRight. */
export function crabBody(
  { SCENE, play, LOOP, STILL, rough = 1 },
  group,
  selector,
  own,
) {
  const parts = {
    // The body rolls over the feet of one side, so they stay on the sand.
    hops: [
      (p) => [
        p.hop + 13 * Math.sin((Math.abs(p.lean) * Math.PI) / 180),
        p.lean,
      ],
      [0.15, 0.4],
      (hop, lean) =>
        moved(`translateY(${round(-hop, 1)}px) rotate(${round(lean, 1)}deg)`),
    ],
    dips: [
      (p) => [p.dip],
      [0.05],
      (dip) => moved(`translateY(${round(6 * dip, 2)}px)`),
    ],
    bends: [
      (p) => [p.dip],
      [0.05],
      (dip) =>
        moved(`scale(${round(1 + 0.12 * dip)}, ${round(1 - 0.6 * dip)})`),
    ],
    "left .claw": [(p) => [p.left], [4], (v) => turned(round(v, 0))],
    "right .claw": [(p) => [p.right], [4], (v) => turned(round(v, 0))],
    "left .lifts": [(p) => [p.liftLeft], [1], (v) => turned(round(-v, 0))],
    "right .lifts": [(p) => [p.liftRight], [1], (v) => turned(round(-v, 0))],
  };
  return Object.entries(parts).flatMap(([part, [take, slack, print]]) => {
    const name = `${group}-${part.replace(" .", "-")}`;
    play(`${selector} .${part}`, name, LOOP);
    return [
      `${SCENE} ${selector} .${part} { ${print(...take(own(STILL)))} }`,
      frames(
        name,
        LOOP,
        follow(
          [[0, LOOP]],
          (t) => take(own(t)),
          slack.map((v) => v * rough),
          0.05,
        ),
        print,
        2,
      ),
    ];
  });
}

/** The crab runs sideways from place to place: `runs` are [from, to, place]. */
export function crabWay({ play, LOOP, EASE }, who, runs, home) {
  let last = home;
  const way = [[0, home]];
  for (const [from, till, next] of runs) {
    way.push([from, last], [till, next]);
    last = next;
  }
  way.push([LOOP, home]);
  const legs = [
    [0, 0],
    ...runs.flatMap(([a, b]) => [
      [a, 0],
      [a + 0.01, 1],
      [b - 0.08, 1],
      [b - 0.07, 0],
    ]),
    [LOOP, 0],
  ];
  const sees = (on) => `visibility: ${on ? "visible" : "hidden"};`;
  play(`.${who}`, who, LOOP, EASE);
  play(`.${who} .runs`, `${who}-runs`, LOOP);
  play(`.${who} .rests`, `${who}-rests`, LOOP);
  return [
    frames(who, LOOP, way, crabSpot),
    frames(`${who}-runs`, LOOP, legs, sees),
    frames(`${who}-rests`, LOOP, legs, (on) => sees(!on)),
  ];
}
export const crabSpot = ({ x, y, size }) =>
  moved(`translate(${round(x, 1)}px, ${round(y, 1)}px) scale(${round(size)})`);
