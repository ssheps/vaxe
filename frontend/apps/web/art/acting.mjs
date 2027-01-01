/**
 * Writes those who play a scene on the beach as keyframes: the way over the sand,
 * the shadow, the back, the legs, the arms, the head and the face. What they do is
 * counted by art/troupe.mjs and by the scene itself.
 */
import * as camera from "../features/city/scene/camera.ts";
import {
  casts,
  faded,
  follow,
  fore,
  frames,
  moved,
  placed,
  round,
  spansOf,
  still,
  stillCast,
  stood,
  switched,
  unwound,
  upper,
} from "./keyframes.mjs";
import { EASE, hands, limb, posing } from "./writer.mjs";

const lowered = (sink, text) =>
  text.replace("transform:", `transform: translateY(${round(sink, 1)}px)`);
const leaned = (sink, lean) =>
  moved(`translateY(${round(sink, 1)}px) rotate(${round(lean, 1)}deg)`);
/** What is in the hand keeps upright, however the arm turns and shortens. */
const evened = ([u, , f, b], lean, tilt) =>
  moved(
    `scaleY(${round(1 / b, 2)}) rotate(${round(tilt - u - f - lean, 1)}deg)`,
  );

/** How exact the legs are: two angles with their lengths and the height. */
const FINE = [2.2, 0.03, 3, 0.03, 0.35];
/**
 * `play` is the module of the scene with bodies, hands and heads, STILL the moment
 * of the still picture, `full(who, k)` tells when something is in this hand.
 */
export function acting({
  scene,
  city,
  path,
  play: bodies,
  STILL,
  full,
  fine = FINE,
}) {
  const { SCENE, play } = scene;
  const { LOOP, place, moves, seated, shadow, low, climbs, seen } = path;

  /** Seen only in these windows; without movement as in the still picture. */
  function shown(selector, name, windows) {
    const rows = [[0, +windows.some(([a]) => a <= 0)]];
    for (const [a, b] of windows) {
      if (a > 0) rows.push([a, 0], [a + 0.01, 1]);
      if (b < LOOP) rows.push([b, 1], [b + 0.01, 0]);
    }
    rows.push([LOOP, rows.at(-1)[1]]);
    play(selector, name, LOOP);
    const now = windows.some(([a, b]) => a <= STILL && STILL <= b);
    return [
      ...(now ? [] : [`${SCENE} ${selector} { opacity: 0; }`]),
      frames(name, LOOP, rows, faded),
    ];
  }

  function legs(who) {
    const cuts = bodies.stance(who).map(([t]) => t);
    return [
      ["a", -1],
      ["b", 1],
    ].flatMap(([side, k]) => {
      const row = (t) => {
        const { angles, sink } = bodies.leg(who, k, t);
        return [...angles, sink];
      };
      const rows = unwound(follow(spansOf(LOOP, cuts), row, fine, 0.08));
      const of = (part) => `.${who} .${side} .${part}`;
      play(of("thigh"), `${who}-thigh-${side}`, LOOP);
      play(of("shin"), `${who}-shin-${side}`, LOOP);
      const [u, a, f, b, sink] = row(STILL);
      return [
        `${SCENE} ${of("thigh")} { ${lowered(sink, upper(u, a))} }`,
        `${SCENE} ${of("shin")} { ${fore(a, f, b)} }`,
        frames(
          `${who}-thigh-${side}`,
          LOOP,
          rows,
          (u, a, _f, _b, sink) => lowered(sink, upper(u, a)),
          2,
        ),
        frames(
          `${who}-shin-${side}`,
          LOOP,
          rows,
          (_, a, f, b) => fore(a, f, b),
          2,
        ),
      ];
    });
  }

  function arms(who) {
    return hands.flatMap(([hand, k]) => {
      const keys = bodies.hands(who, k);
      const one = `.${who} .${hand}`;
      const held = full(who, k);
      play(one, `${who}-${hand}`, LOOP, EASE);
      play(`${one} .hand`, `${who}-${hand}-end`, LOOP, EASE);
      if (held.length)
        play(`${one} .evens`, `${who}-${hand}-evens`, LOOP, EASE);
      const now = bodies.arm(who, k, STILL);
      const lean = (t) => bodies.body(who, t)[1];
      return [
        ...posing(`${SCENE} ${one}`, now),
        ...(held.length
          ? [`${SCENE} ${one} .evens { ${evened(now.angles, 0, 0)} }`]
          : []),
        ...limb(`${who}-${hand}`, LOOP, keys),
        ...(held.length
          ? [
              frames(
                `${who}-${hand}-evens`,
                LOOP,
                keys
                  .filter(([t], i) => {
                    const [a, b] = [
                      keys[i - 1]?.[0] ?? 0,
                      keys[i + 1]?.[0] ?? LOOP,
                    ];
                    const needed = ([from, to]) => from < b && to > a;
                    return t === 0 || t === LOOP || held.some(needed);
                  })
                  .map(([t, { angles }, tilt]) => [t, angles, lean(t), tilt]),
                evened,
                2,
              ),
            ]
          : []),
      ];
    });
  }

  function head(who) {
    const looks = bodies.looks[who];
    const classes = { left: "to-left", right: "to-right" };
    const nods = [
      [0, 0],
      ...bodies.bows[who],
      ...bodies.laughs(who),
      [LOOP, 0],
    ].sort(([a], [b]) => a - b);
    const now = bodies.look(who, STILL);
    play(`.${who} .nods`, `${who}-nods`, LOOP, EASE);
    const sides = ["left", "right", "ahead", "front"].flatMap((look) => {
      const name = classes[look] ?? look;
      play(`.${who} .${name}`, `${who}-${name}`, LOOP);
      return [
        ...(look === now ? [] : [`${SCENE} .${who} .${name} { opacity: 0; }`]),
        switched(`${who}-${name}`, LOOP, looks, look),
      ];
    });
    return [
      ...sides,
      frames(`${who}-nods`, LOOP, nods, (a) => moved(`rotate(${a}deg)`)),
      ...bodies
        .faces(who)
        .flatMap(([face, windows]) =>
          shown(`.${who} .${face}`, `${who}-${face}`, windows),
        ),
    ];
  }

  function person(who) {
    const spot = (t) => place(who, t);
    const spans = spansOf(LOOP, moves(who).flat());
    const sits = seated(who)
      .flatMap(([a, b]) => [
        [a, a + camera.SITS],
        [b, b + camera.SITS],
      ])
      .filter(([a, b]) => a > 0 && b < LOOP);
    const shade = (t) => shadow(spot(t), low(who, t));
    // A squat on the way down is a moment of the legs, not a stop of the body.
    const torso = bodies
      .stance(who)
      .filter(([t]) => !sits.some(([a, b]) => t > a && t < b));
    play(`.${who}`, who, LOOP);
    play(`.${who} .casts`, `dark-${who}`, LOOP);
    play(`.${who} .cast`, `cast-${who}`, LOOP);
    play(`.${who} .torso`, `${who}-torso`, LOOP, EASE);
    const [sink, lean] = bodies.body(who, STILL);
    const where = (t) => stood(spot(t), climbs(spot(t)));
    return [
      still(`${city}${SCENE} .${who}`, camera.pose(spot(STILL)), 1),
      stillCast(`${SCENE} .${who} .casts`, shade(STILL)),
      `${SCENE} .${who} .torso { ${leaned(sink, lean)} }`,
      seen
        ? frames(
            who,
            LOOP,
            follow(
              spans,
              (t) => [...where(t), seen(who, t)],
              [0.09, 0.12, 0.003, 0.04],
              0.05,
            ),
            (shift, rise, size, o) =>
              `${placed(shift, rise, size)} ${faded(o)}`,
          )
        : frames(
            who,
            LOOP,
            follow(spans, where, [0.09, 0.12, 0.003], 0.05),
            placed,
          ),
      ...casts(
        who,
        LOOP,
        spansOf(LOOP, [...moves(who).flat(), ...sits.flat()]),
        shade,
        3,
      ),
      frames(`${who}-torso`, LOOP, torso, leaned),
      ...legs(who),
      ...arms(who),
      ...head(who),
    ];
  }
  return { shown, person };
}
