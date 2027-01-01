import { Coat, Fade, Nape, Person, Profile, Shadow } from "../scene/people";
import { near, FAR, EYE } from "../scene/camera.ts";
import { BareArm, BareLeg, Startled } from "./figures";
import { Front } from "./flat-crab";
import { Slipper } from "./legs";
import {
  COURT,
  LANDS,
  NET,
  SANDALS,
  actors,
  names,
  type Who,
} from "./late-path.ts";
import { Company, Layer, Stage } from "./stage";
import "./late.css";

/**
 * Two hours before sunset two play volleyball against one, and he calls a newcomer.
 * The last ball falls right at the line. Out of the bush comes a crab with a whistle
 * and the score: they have won.
 */
export default function Late() {
  return (
    <Stage name="late" actors={actors}>
      <div className="match">
        <Layer className="court">
          <path className="tape" d={outline} />
          <g transform={`translate(${on(SANDALS.x, SANDALS.z)}) scale(.6)`}>
            <g className="sandals">
              <g transform="translate(-4.6 0)">
                <Slipper side="a" />
              </g>
              <g transform="translate(4.6 0)">
                <Slipper side="b" />
              </g>
            </g>
          </g>
          <g transform={`translate(${on(LANDS.x, LANDS.z)})`}>
            <path
              className="burst"
              d="M-7 -1Q-13 -5 -16 -11M-2 -3Q-4 -10 -3 -15M5 -2Q9 -8 13 -11"
            />
          </g>
          <g className="beneath">
            <ellipse className="under-ball" rx="6" ry="1.9" />
          </g>
        </Layer>
        {names.map((who) => (
          <Player key={who} who={who} />
        ))}
        <Layer className="net">
          <path className="pole" d={post(NET.far)} strokeWidth="2.6" />
          <path className="mesh" d={mesh.sheet} />
          <path className="cords" d={mesh.cords} />
          <path className="edge" d={mesh.top} />
          <path className="pole" d={post(NET.near)} strokeWidth="4" />
        </Layer>
        <Layer className="game">
          <g className="ball">
            <g className="rises">
              <g className="spins">
                <circle className="white" r="6" />
                <path className="gold" d="M-6 0A6 6 0 0 1 1 -5.9Q-1 -1 -6 0Z" />
                <path className="blue" d="M6 1A6 6 0 0 1 -2 5.7Q0 1 6 1Z" />
              </g>
            </g>
          </g>
        </Layer>
        <Layer className="judging">
          <g className="judge flat-crab">
            <ellipse className="touch" cy="1" rx="17" ry="2.6" />
            <Score />
            <g className="puffs">
              <Front />
              <g transform="translate(0 -9.4)">
                <path className="cord" d="M-5 -5.6Q-4 1 1 .6Q5 0 5.4 -5.8" />
                <path
                  className="whistle"
                  d="M-5.4 -1.9H2.2A2.9 2.9 0 1 1 -.6 1.4L-1 .5H-5.4Z"
                />
                <circle className="pea" cx="1.5" cy="1" r="1" />
              </g>
            </g>
            <path
              className="calls"
              d="M-22 -14Q-25.4 -8.6 -22 -3.2M-26.6 -17.4Q-31.6 -8.6 -26.6 .2M22 -14Q25.4 -8.6 22 -3.2M26.6 -17.4Q31.6 -8.6 26.6 .2"
            />
          </g>
        </Layer>
      </div>
    </Stage>
  );
}

const at = (x: number, z: number, h = 0) =>
  [FAR.x + x * near(z), FAR.y + (EYE - h) * near(z)] as const;
const on = (x: number, z: number, h = 0) =>
  at(x, z, h)
    .map((v) => v.toFixed(1))
    .join(" ");
const { west, east, near: front, far: back } = COURT;
const outline = `M${on(west, front)}L${on(west, back)}L${on(east, back)}L${on(east, front)}Z`;
const post = (z: number) => `M${on(NET.x, z)}L${on(NET.x, z, NET.high + 2)}`;

/** The net goes away from the viewer: its cells get smaller and closer. */
const mesh = (() => {
  const { high, low, x } = NET;
  const cells = 10;
  const to = (k: number, h: number) =>
    on(x, NET.near + (NET.far - NET.near) * k, h);
  const rows = [0, 1, 2, 3, 4].map((i) => low + ((high - low) * i) / 5);
  const up = Array.from(
    { length: cells + 1 },
    (_, i) => `M${to(i / cells, low)}L${to(i / cells, high)}`,
  );
  return {
    sheet: `M${to(0, high)}L${to(1, high)}L${to(1, low)}L${to(0, low)}Z`,
    cords: up.join("") + rows.map((h) => `M${to(0, h)}L${to(1, h)}`).join(""),
    top: `M${to(0, high)}L${to(1, high)}`,
  };
})();

/** 20 turns into 21. Only figures: nothing here needs a translation. */
function Score() {
  return (
    <g className="board">
      <path className="grip" d="M-13.6 -30V-13M13.6 -30V-13" />
      <path className="wood" d="M-21 -52H21V-28H-21Z" />
      <path className="sheets" d="M-19 -50H-1V-30H-19ZM1 -50H19V-30H1Z" />
      <text className="cool" x="-10" y="-34.4">
        19
      </text>
      <g className="old">
        <text className="warm" x="10" y="-34.4">
          20
        </text>
      </g>
      <g className="new">
        <text className="warm" x="10" y="-34.4">
          21
        </text>
      </g>
      <path
        className="rings"
        d="M-14 -53.4V-49.4M-6 -53.4V-49.4M6 -53.4V-49.4M14 -53.4V-49.4"
      />
    </g>
  );
}

const LOOKS: Record<Who, { coat: string; hair: string; skin?: string }> = {
  girl: { coat: "#1f9c98", hair: "#2b2230" },
  mate: { coat: "#5a50a8", hair: "#241a2b" },
  lone: { coat: "#d6457a", hair: "#3a2a24", skin: "#c98a5c" },
  hero: { coat: "#f0642a", hair: "#2b2230" },
};

/** From the side in the game; to the viewer when the judge comes. */
function Player({ who }: { who: Who }) {
  const bun = who === "girl";
  const side = (looks: 1 | -1) => (
    <Profile
      looks={looks}
      className={looks > 0 ? "to-right" : "to-left"}
      cropped
    >
      <path className="eyes" d="M4.2 -1.4v.1" />
      {bun && <circle className="hair" cx="-4" cy="-10" r="3.8" />}
    </Profile>
  );
  return (
    <Company className={who}>
      <Fade id={`${who}-shade`} />
      <g className="casts">
        <g className="parts">
          <Shadow fill={`${who}-shade`} />
        </g>
      </g>
      <Person {...LOOKS[who]}>
        <g className="leaps">
          <g className={bun ? "falls" : undefined}>
            <BareLeg side="a" sandal={who === "hero"} />
            <BareLeg side="b" sandal={who === "hero"} />
            <g className="torso">
              <Coat />
              <g className="nods">
                {side(1)}
                {side(-1)}
              </g>
              {who === "hero" && (
                <g className="ahead">
                  <Nape />
                </g>
              )}
              <g className="front">
                {bun && <circle className="hair" cy="-97" r="4" />}
                <Startled />
              </g>
              <BareArm side="left" x={-9.6} />
              <BareArm side="right" x={9.6} />
            </g>
          </g>
        </g>
      </Person>
    </Company>
  );
}
