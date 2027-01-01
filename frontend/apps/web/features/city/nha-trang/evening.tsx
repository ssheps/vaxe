import type { ReactNode } from "react";
import { EYE, FAR, UNIT, near, type Spot } from "../scene/camera.ts";
import { Coat, Fade, Nape, Person, Profile, Shadow } from "../scene/people";
import {
  LANTERN,
  PLAID,
  actors,
  crabs,
  names,
  type Who,
} from "./evening-path.ts";
import { BareArm, BareLeg, Held, Phone, Startled } from "./figures";
import { Cast, Front } from "./flat-crab";
import { Company, Layer, Stage } from "./stage";
import "./evening.css";

/**
 * It is dark, and the fifth comes to see the sunset. There is no room on the plaid,
 * so one stands up and they play charades. Then lights go on far away, all five run
 * there, and four crabs sit down to talk it over.
 */
export default function Evening() {
  return (
    <Stage name="evening" actors={actors}>
      <div className="charades">
        <Layer className="ground">
          <defs>
            <radialGradient id="nha-trang-halo">
              <stop stopColor="#ffdf94" stopOpacity=".95" />
              <stop offset=".45" stopColor="#ffc46e" stopOpacity=".4" />
              <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
            </radialGradient>
          </defs>
          <Terrace />
          <g className="at-lantern">
            <ellipse
              className="halo"
              cx={at({ x: LANTERN.x - 50, z: 1090 })[0]}
              cy={at({ x: 0, z: 1090 })[1]}
              rx="118"
              ry="36"
            />
          </g>
          <g transform={`translate(${on(PLAID.left, PLAID.near)})`}>
            <g className="plaid-laid">
              <g className="plaid">
                <path className="wool" d={piece(0, 1, 0, 1)} />
                <path className="checks" d={CHECKS} />
                <path className="rim" d={`M0 -.5H${WIDE}V1.1H0Z`} />
              </g>
            </g>
          </g>
        </Layer>
        {names.map((who) => (
          <Member key={who} who={who} />
        ))}
        <Layer className="things">
          <g className="at-lantern">
            <g transform={stand(LANTERN)}>
              <ellipse className="touch" rx="7" ry="1.6" />
              <g transform="translate(0 -17)">
                <Lantern />
              </g>
            </g>
          </g>
        </Layer>
        <Layer className="guests">
          {crabs.map((name, i) => (
            <g key={name} className={`guest flat-crab ${name}`}>
              <Cast>
                <Front />
              </Cast>
              <Front />
              <Says sign={SIGNS[i] ?? ""} turned={i > 1} />
            </g>
          ))}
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
const stand = ({ x, z }: Spot) =>
  `translate(${on(x, z)}) scale(${(near(z) * UNIT).toFixed(3)})`;

/** A piece of the plaid from its near left corner, in shares of both sides. */
function piece(a: number, b: number, from: number, to: number) {
  const { left, right, near: front, far } = PLAID;
  const [x0, y0] = at({ x: left, z: front });
  const point = (kx: number, kz: number) => {
    const [x, y] = at({
      x: left + (right - left) * kx,
      z: front + (far - front) * kz,
    });
    return `${(x - x0).toFixed(1)} ${(y - y0).toFixed(1)}`;
  };
  return `M${point(a, from)}L${point(b, from)}L${point(b, to)}L${point(a, to)}Z`;
}
const CHECKS =
  [0.06, 0.26, 0.46, 0.66, 0.86].map((k) => piece(k, k + 0.08, 0, 1)).join("") +
  piece(0, 1, 0.18, 0.36) +
  piece(0, 1, 0.64, 0.82);
const WIDE = ((PLAID.right - PLAID.left) * near(PLAID.near)).toFixed(1);

// ————— Over the road, among the palms: dark at first, then full of light.
const ROPES = [
  { from: [738, 188], to: [764, 184], bulbs: 5 },
  { from: [764, 184], to: [803, 189], bulbs: 6 },
] as const;
const rope = ({ from: [a, b], to: [c, d] }: (typeof ROPES)[number]) =>
  `M${a} ${b}Q${(a + c) / 2} ${(b + d) / 2 + 8} ${c} ${d}`;
const bulbs = ROPES.flatMap(({ from: [a, b], to: [c, d], bulbs: count }) =>
  Array.from({ length: count }, (_, i) => {
    const k = (i + 0.5) / count;
    const y = b + (d - b) * k + 16 * k * (1 - k) + 0.6;
    return `M${(a + (c - a) * k).toFixed(1)} ${y.toFixed(1)}v.1`;
  }),
);
/** Who has come stands at the counter: from here only heads and shoulders. */
const INSIDE: Record<Who, number> = {
  tea: 754,
  five: 761,
  hero: 767,
  she: 774,
  he: 782,
};
function Terrace() {
  return (
    <g className="terrace">
      <path className="wall" d="M745 208V191H795V208Z" />
      <path className="roof" d="M743 197V190H797V197Z" />
      <path className="wire" d={ROPES.map(rope).join("")} />
      <path className="bulbs" d={bulbs.join("")} />
      <g className="open">
        <ellipse className="halo" cx="770" cy="199" rx="62" ry="27" />
        <path className="warm" d="M747 208V196H793V208Z" />
        <path className="awning" d="M743 196.6L749 190.4H791L797 196.6Z" />
        <path
          className="stripe"
          d="M749 190.4h7l-2 6.2h-8zM763 190.4h7v6.2h-8zM777 190.4h7l1 6.2h-8z"
        />
        <path className="counter" d="M747 204.6H793V208H747Z" />
        <path className="lamps" d="M757 200.4v.1M770 200.4v.1M783 200.4v.1" />
        {names.map((who) => (
          <path
            key={who}
            className={`inside in-${who}`}
            d={`M${INSIDE[who]} 200.6v.1M${INSIDE[who]} 203.4v2`}
          />
        ))}
        <path className="gleams" d="M742 214h56M752 219h38M762 225h20" />
      </g>
      {[0, 1, 2, 3].map((part) => (
        <path
          key={part}
          className={`bulbs on part-${part}`}
          d={bulbs.slice(part * 3, part * 3 + 3).join("")}
        />
      ))}
    </g>
  );
}

// ————— People.
const LOOKS: Record<Who, { coat: string; hair: string; skin?: string }> = {
  hero: { coat: "#f0642a", hair: "#2b2230" },
  tea: { coat: "#1f9c98", hair: "#b8642f", skin: "#f0bd98" },
  she: { coat: "#f6ead0", hair: "#3a2b38" },
  he: { coat: "#6a60c0", hair: "#241a2b", skin: "#c98a5c" },
  five: { coat: "#f7c52f", hair: "#1d1626", skin: "#a9683f" },
};
const HANDS: Partial<Record<Who, { left?: ReactNode; right?: ReactNode }>> = {
  hero: { left: <Pincer />, right: <Pincer /> },
  tea: {
    right: (
      <Held>
        <Bundle />
      </Held>
    ),
  },
  he: {
    left: (
      <Held>
        <g className="lantern">
          <circle className="halo" cy="9" r="34" />
          <Lantern />
        </g>
      </Held>
    ),
  },
  five: {
    right: (
      <Held>
        <Phone />
      </Held>
    ),
  },
};

/**
 * Who sits with the face to the viewer has the legs in front of the body, who
 * stands behind it: two pairs move alike, one of them is seen.
 */
function Member({ who }: { who: Who }) {
  const bun = who === "tea";
  const bob = who === "she";
  const sack = who === "five";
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
  const aside = "M-8 -73Q-19 -72 -19 -60V-49Q-14 -45 -8 -47Z";
  return (
    <Company className={who}>
      <Fade id={`${who}-dusk`} />
      <g className="casts">
        <Shadow fill={`${who}-dusk`} />
      </g>
      <Person {...LOOKS[who]}>
        <g className="standing">
          <BareLeg side="a" />
          <BareLeg side="b" />
        </g>
        <g className="torso">
          {sack && (
            <>
              <path className="sack to-right" d={aside} />
              <g className="to-left">
                <path className="sack" transform="scale(-1 1)" d={aside} />
              </g>
            </>
          )}
          <Coat />
          {sack && (
            <>
              <path className="straps front" d="M-7 -76V-54M7 -76V-54" />
              <g className="ahead">
                <path
                  className="sack"
                  d="M-9 -74Q0 -80 9 -74V-46Q0 -42 -9 -46Z"
                />
                <path className="pocket" d="M-6 -60H6V-49H-6Z" />
              </g>
            </>
          )}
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
              <path
                className="doubt"
                d="M-1.6 -81.6L2 -82.6M-5 -90.4l2.8 -.9M5 -92.4l-2.8 -.6"
              />
            </g>
          </g>
          {who === "hero" && (
            <path className="idea" d="M-9 -101l-5 -6M0 -104v-8M9 -101l5 -6" />
          )}
          {sack && <path className="rays" d={RAYS} />}
        </g>
        <g className="sitting">
          <BareLeg side="a" />
          <BareLeg side="b" />
        </g>
        <g className="torso">
          <BareArm side="left" x={-9.6}>
            {HANDS[who]?.left}
          </BareArm>
          <BareArm side="right" x={9.6}>
            {HANDS[who]?.right}
          </BareArm>
        </g>
      </Person>
    </Company>
  );
}
/** The head is the sun for a while. */
const RAYS = [-100, -66, -33, 0, 33, 66, 100]
  .map((angle) => {
    const [s, c] = [
      Math.sin((angle * Math.PI) / 180),
      Math.cos((angle * Math.PI) / 180),
    ];
    const point = (r: number) =>
      `${(r * s).toFixed(1)} ${(-86 - r * c).toFixed(1)}`;
    return `M${point(23)}L${point(29)}`;
  })
  .join("");

/** Two fingers open and close, as a claw does. */
function Pincer() {
  return (
    <g transform="translate(0 18)">
      <g className="pincer">
        <path className="fingers" d="M-1.4 0L-4 7.4M1.4 0L4 7.4" />
      </g>
    </g>
  );
}

/** Hangs from the hand; its foot is 17 below. */
function Lantern() {
  return (
    <>
      <path className="iron" d="M-3.8 5Q0 -4 3.8 5" />
      <path className="tin" d="M-4.6 4H4.6L5.4 7H-5.4ZM-5.4 14H5.4V17H-5.4Z" />
      <path className="flame" d="M-4.2 7H4.2V14H-4.2Z" />
    </>
  );
}

/** The plaid on the way: it hangs over the arm. */
function Bundle() {
  return (
    <g className="bundle">
      <path className="wool" d="M-6.4 -3Q0 -5.4 6.4 -3L7 14.4Q0 16 -7 14.4Z" />
      <path
        className="checks"
        d="M-4.4 -3.8h3L-1.6 15.2h-3zM2.6 -4L5 -3.4L5.4 14.8L3 15.2zM-6.6 3.4H6.6V7H-6.8z"
      />
    </g>
  );
}

/** What crabs say: signs that are no letters of any language. */
const SIGNS = [
  "M-9 -4L-5 0L-9 4M-1 -5V5M3 5Q7 -6 10 5",
  "M-6 -3L0 5L6 -3M0 -6v.1",
  "M-7 0a3 3 0 1 0 .1 0M3 -4L8 0L3 4",
  "M-9 4L-5 -4L-1 4M3 -3h7M3 3h7",
];
function Says({ sign, turned }: { sign: string; turned: boolean }) {
  return (
    <g transform="translate(0 -43)">
      <g className="says">
        <path
          className="paper"
          transform={turned ? "scale(-1 1)" : undefined}
          d="M-4 10L-7 19L5 10Z"
        />
        <rect className="paper" x="-15" y="-11" width="30" height="22" rx="9" />
        <path className="sign" d={sign} />
      </g>
    </g>
  );
}
