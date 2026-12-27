/**
 * Writes how somebody squats down at `JOIN` and gets up before `LEAVE`: the feet
 * stay, the hips carry the body. The poses are in art/castle.mjs.
 */
import { SITS, smooth } from "../features/city/scene/camera.ts";
import { DOWN, leg } from "./castle.mjs";
import {
  follow,
  fore,
  frames,
  moved,
  round,
  unwound,
  upper,
} from "./keyframes.mjs";

const legs = [
  ["a", -1],
  ["b", 1],
];
const bones = ({ angles: [u, a, f, b] }) => [upper(u, a), fore(a, f, b)];
const lowered = (y, text) =>
  text.replace("transform:", `transform: translate(0px, ${round(y, 1)}px)`);

export function squats(SCENE, play, LOOP, JOIN, LEAVE) {
  const spans = [
    [0, JOIN],
    [JOIN, JOIN + 1.6],
    [JOIN + 1.6, LEAVE - 1.6],
    [LEAVE - 1.6, LEAVE],
    [LEAVE, LOOP],
  ];
  const sunk = (t) =>
    DOWN * (smooth(JOIN, JOIN + SITS, t) - smooth(LEAVE - SITS, LEAVE, t));
  play(".comes .sinks", "sinks", LOOP);
  return [
    `${SCENE} .sinks { ${moved(`translateY(${DOWN}px)`)} }`,
    frames(
      "sinks",
      LOOP,
      follow(spans, (t) => [sunk(t)], [0.15], 0.05),
      (y) => moved(`translateY(${round(y, 1)}px)`),
    ),
    ...legs.flatMap(([side, s]) => {
      const [u, f] = bones(leg(s, DOWN));
      play(`.comes .thigh.${side}`, `thigh-${side}`, LOOP);
      play(`.comes .thigh.${side} .shin`, `shin-${side}`, LOOP);
      const rows = unwound(
        follow(
          spans,
          (t) => [...leg(s, sunk(t)).angles, sunk(t)],
          [1.2, 0.012, 1.8, 0.012, 0.15],
          0.05,
        ),
      );
      return [
        `${SCENE} .thigh.${side} { ${lowered(DOWN, u)} }`,
        `${SCENE} .thigh.${side} .shin { ${f} }`,
        frames(`thigh-${side}`, LOOP, rows, (u, a, _f, _b, y) =>
          lowered(y, upper(u, a)),
        ),
        frames(`shin-${side}`, LOOP, rows, (_, a, f, b) => fore(a, f, b)),
      ];
    }),
  ];
}
