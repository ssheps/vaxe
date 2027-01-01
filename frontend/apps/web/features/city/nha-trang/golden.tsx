import type { ReactNode } from "react";
import { EYE, FAR, UNIT, near, type Spot } from "../scene/camera.ts";
import { Coat, Fade, Nape, Person, Profile, Shadow } from "../scene/people";
import { BareArm, BareLeg, Startled } from "./figures";
import { Front } from "./flat-crab";
import { BOX, FLASK, MAT, actors, names, type Who } from "./golden-path.ts";
import { Company, Layer, Stage } from "./stage";
import "./golden.css";

/**
 * Four have agreed to meet the sunset and do not recognise each other. One lifts
 * the phone like a sign: all have the same picture. A mat, a flask of tea and a
 * board game make one evening for four.
 */
export default function Golden() {
  return (
    <Stage name="golden" actors={actors}>
      <div className="meeting">
        <Layer className="ground">
          <g transform={`translate(${on(MAT.right, MAT.near)})`}>
            <g className="mat-laid">
              <g className="mat">
                <path className="cloth" d={strip(0, 1)} />
                <path className="stripes" d={strip(0.12, 0.24)} />
                <path className="stripes" d={strip(0.76, 0.88)} />
                <path className="rim" d={`M0 -.5H${WIDE}V1.1H0Z`} />
              </g>
            </g>
          </g>
          <g className="roll">
            <g className="end">
              <circle className="cloth" r="5.4" />
            </g>
            <g className="tube">
              <path className="cloth" d="M0 -5.4H1V5.4H0Z" />
              <path
                className="stripes"
                d="M.16 -5.4H.28V5.4H.16ZM.72 -5.4H.84V5.4H.72Z"
              />
            </g>
            <g className="lid">
              <circle className="cut" r="5.4" />
              <g className="curl">
                <path className="spiral" d={SPIRAL} />
              </g>
            </g>
          </g>
        </Layer>
        {names.map((who) => (
          <Member key={who} who={who} />
        ))}
        <Layer className="things">
          <Stands className="at-flask" at={FLASK} up={13}>
            <Flask />
          </Stands>
          <Stands className="at-box" at={BOX} up={6.4}>
            <Box />
          </Stands>
        </Layer>
        <Layer className="guests">
          <g className="crab-there flat-crab">
            <g className="crab-cast">
              <g transform="matrix(1 0 1.5 -.2 0 1)">
                <ShellUp />
                <Front />
              </g>
            </g>
            <ShellUp />
            <Front />
          </g>
        </Layer>
      </div>
    </Stage>
  );
}

const at = ({ x, z }: Spot) =>
  [FAR.x + x * near(z), FAR.y + EYE * near(z)] as const;
const on = (x: number, z: number) =>
  at({ x, z })
    .map((v) => v.toFixed(1))
    .join(" ");
/** A strip of the mat along the shore, from its near right corner. */
function strip(from: number, to: number) {
  const [x0, y0] = at({ x: MAT.right, z: MAT.near });
  const point = (x: number, k: number) => {
    const [px, py] = at({ x, z: MAT.near + (MAT.far - MAT.near) * k });
    return `${(px - x0).toFixed(1)} ${(py - y0).toFixed(1)}`;
  };
  const { left, right } = MAT;
  return `M${point(right, from)}L${point(left, from)}L${point(left, to)}L${point(right, to)}Z`;
}
/** From the right end of the mat to the left one, on the near side. */
const WIDE = ((MAT.left - MAT.right) * near(MAT.near)).toFixed(1);
const SPIRAL =
  "M.4 .2Q1.6 -1.4 -.4 -1.7Q-2.8 -1.4 -2.4 .8Q-1.4 3.2 1.4 2.8Q4 1.8 3.6 -1.2";

/** A thing on the sand; `up` is how high its middle is. */
function Stands({
  className,
  at: spot,
  up,
  children,
}: {
  className: string;
  at: Spot;
  up: number;
  children: ReactNode;
}) {
  const size = near(spot.z) * UNIT;
  return (
    <g transform={`translate(${on(spot.x, spot.z)}) scale(${size.toFixed(3)})`}>
      <g className={className}>
        <ellipse className="touch" cx="-5" rx="13" ry="2" />
        <g transform={`translate(0 ${-up})`}>{children}</g>
      </g>
    </g>
  );
}

const LOOKS: Record<Who, { coat: string; hair: string; skin?: string }> = {
  hero: { coat: "#f0642a", hair: "#2b2230" },
  tea: { coat: "#1f9c98", hair: "#b8642f", skin: "#f0bd98" },
  she: { coat: "#f6ead0", hair: "#3a2b38" },
  he: { coat: "#5a50a8", hair: "#241a2b", skin: "#c98a5c" },
};

/** What everybody has in the hands: the same things lie on the sand later. */
const HANDS: Record<Who, { left: ReactNode; right: ReactNode }> = {
  hero: {
    left: (
      <>
        <Carried />
        <Cup />
      </>
    ),
    right: (
      <>
        <Carried />
        <Phone />
        <Cup />
      </>
    ),
  },
  tea: {
    left: <Flask />,
    right: (
      <>
        <Phone />
        <Cup stream />
      </>
    ),
  },
  she: {
    left: <Cup />,
    right: (
      <>
        <Phone />
        <Cup />
      </>
    ),
  },
  he: {
    left: <Cup />,
    right: (
      <>
        <g transform="translate(-10.5 0)">
          <Box />
        </g>
        <Cup />
      </>
    ),
  },
};

/**
 * The arms are in front of the body, and behind it when the back is to the viewer:
 * two pairs move alike, one of them is seen.
 */
function Member({ who }: { who: Who }) {
  const bun = who === "tea";
  const bob = who === "she";
  const arms = (
    <>
      <BareArm side="left" x={-9.6}>
        <Held>{HANDS[who].left}</Held>
      </BareArm>
      <BareArm side="right" x={9.6}>
        <Held>{HANDS[who].right}</Held>
      </BareArm>
    </>
  );
  const side = (looks: 1 | -1) => (
    <Profile
      looks={looks}
      className={looks > 0 ? "to-right" : "to-left"}
      cropped={!bob}
    >
      <path className="eyes" d="M4.2 -1.4v.1" />
      {bun && <circle className="hair" cx="-4" cy="-10" r="3.8" />}
    </Profile>
  );
  return (
    <Company className={who}>
      <Fade id={`${who}-dusk`} />
      <g className="casts">
        <Shadow fill={`${who}-dusk`} />
      </g>
      <Person {...LOOKS[who]}>
        <BareLeg side="a" lap />
        <BareLeg side="b" lap />
        <g className="torso">
          <g className="under">{arms}</g>
          <Coat />
          <g className="nods">
            {side(1)}
            {side(-1)}
            <g className="ahead">
              <Nape />
              {bun && <circle className="hair" cy="-98" r="3.8" />}
              {bob && (
                <path
                  className="hair"
                  d="M-8.5 -88Q-10.6 -78 -7.4 -75.4H7.4Q10.6 -78 8.5 -88Z"
                />
              )}
            </g>
            <g className="front">
              {bun && <circle className="hair" cy="-97.6" r="4" />}
              {bob && (
                <path
                  className="hair"
                  d="M-8.4 -90Q-11 -80 -8.4 -75.4L-5 -78V-90ZM8.4 -90Q11 -80 8.4 -75.4L5 -78V-90Z"
                />
              )}
              <Startled />
              <path className="smile calm" d="M-2.8 -83Q0 -80.8 2.8 -83" />
            </g>
          </g>
          <g className="over">{arms}</g>
        </g>
      </Person>
    </Company>
  );
}

/** In the palm, and upright however the arm turns. */
function Held({ children }: { children: ReactNode }) {
  return (
    <g transform="translate(0 16.5)">
      <g className="evens">{children}</g>
    </g>
  );
}

/** The mat on the way: on the sand its end turns to the viewer. */
function Carried() {
  return (
    <g className="carried">
      <g className="tube">
        <path
          className="cloth"
          d="M-17 0Q-17 -5.4 -12 -5.4H15V5.4H-12Q-17 5.4 -17 0Z"
        />
        <path className="stripes" d="M-10 -5.4h3V5.4h-3zM8 -5.4h3V5.4h-3z" />
      </g>
      <g className="lid">
        <circle className="cut" r="5.4" />
        <path className="spiral" d={SPIRAL} />
      </g>
    </g>
  );
}

/** From behind it is dark; the screen has the sun over the water. */
function Phone() {
  return (
    <g className="phone-held">
      <g className="phone">
        <rect
          className="case"
          x="-4.3"
          y="-12"
          width="8.6"
          height="14.4"
          rx="1.8"
        />
        <g className="screen">
          <circle className="glow" cy="-6" r="15" />
          <rect
            className="case"
            x="-5.6"
            y="-15"
            width="11.2"
            height="18.6"
            rx="2.2"
          />
          <path className="air" d="M-4.3 -13.6H4.3V-4.6H-4.3Z" />
          <path className="disc" d="M-3.2 -4.6A3.2 3.2 0 0 1 3.2 -4.6Z" />
          <path className="water" d="M-4.3 -4.6H4.3V2.2H-4.3Z" />
        </g>
      </g>
    </g>
  );
}

function Flask() {
  return (
    <g className="flask">
      <path
        className="steel"
        d="M-4.2 -6.6Q-4.2 -9 -2.4 -9.6H2.4Q4.2 -9 4.2 -6.6V11Q4.2 13 2.4 13H-2.4Q-4.2 13 -4.2 11Z"
      />
      <path className="ring" d="M-4.2 4H4.2V6.6H-4.2Z" />
      <path className="neck" d="M-2.6 -11.4H2.6V-9.2H-2.6Z" />
      <path className="cap" d="M-3.4 -15.4H3.4V-9.6H-3.4Z" />
    </g>
  );
}

function Cup({ stream = false }: { stream?: boolean }) {
  return (
    <g className="cup">
      <g className="steam">
        <path className="wisp" d="M-.8 -5q-2 -2.6 0 -5.2t0 -5.2" />
        <path className="wisp late" d="M1.4 -4.6q1.8 -2.4 0 -4.8t0 -4.8" />
      </g>
      {stream && <path className="stream" d="M0 -11.4V-1" />}
      <path className="mug" d="M-3.6 -3.8H3.6L2.8 3.6H-2.8Z" />
    </g>
  );
}

/** A board game: a die and a pawn on the lid. */
function Box() {
  return (
    <g className="box">
      <path className="lidded" d="M-10.5 -6.4H10.5V6.4H-10.5Z" />
      <path className="edge" d="M-10.5 -6.4H10.5V-3.2H-10.5Z" />
      <rect
        className="die"
        x="-6.6"
        y="-1.6"
        width="5.8"
        height="5.8"
        rx="1"
        transform="rotate(-10 -3.7 1.3)"
      />
      <path className="dots" d="M-5 .2v.1M-2.6 2.4v.1" />
      <path className="pawn" d="M2 4.4H7.6L5.8 1.2A1.9 1.9 0 1 0 3.8 1.2Z" />
    </g>
  );
}

/** The crab has no phone, but it has a shell with the same rays. */
function ShellUp() {
  return (
    <g className="lifts-shell">
      <g transform="translate(0 -4.5) scale(.86)">
        <path
          className="fan"
          d="M-2.4 -18L-12 -27.6Q-14.4 -31 -12 -34Q-10 -37 -7 -36.4Q-5 -40 -1.6 -38.8Q0 -40 1.6 -38.8Q5 -40 7 -36.4Q10 -37 12 -34Q14.4 -31 12 -27.6L2.4 -18Z"
        />
        <path
          className="ribs"
          d="M0 -20V-37M-1.4 -20L-6 -34.6M1.4 -20L6 -34.6M-2 -19.6L-10.4 -31M2 -19.6L10.4 -31"
        />
      </g>
    </g>
  );
}
