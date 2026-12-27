import {
  ASIDE,
  BACKS,
  HEAP,
  actors,
  layer,
  names,
  stand,
  type Crab,
} from "./night-path.ts";
import { Layer, Stage } from "./stage";
import "./night.css";

/**
 * The night: the crabs rush about the empty beach, until one of them climbs a heap
 * of sand like a stage and trains all the others.
 */
export default function Night() {
  return (
    <Stage name="night" actors={actors}>
      <div className="heap" style={{ zIndex: Math.floor(layer(HEAP)) - 1 }}>
        <Layer>
          <g transform={stand(HEAP)}>
            <path
              className="dune"
              d="M-60 7L-47 4.4L-38 1.2L-30 -4.8L-21 -11.6L-10 -14.4L3 -15.2L14 -13.8L23 -10.4L31 -3.6L40 1.6L49 4L61 7.2L44 10.6L18 12.6L-14 12.8L-42 10.4Z"
            />
            <path
              className="crest"
              d="M-21 -11.6L-10 -14.4L3 -15.2L14 -13.8L23 -10.4L31 -3.6L40 1.6L49 4L61 7.2L44 10.6L30 11.6L33 6L24 .4L15 -6.4L2 -9.6Z"
            />
            <path
              className="ripples"
              d="M-40 6.4q8 -2.6 15 -.6M-26 .2q7 -2.4 12 -.6M-12 7.8q9 -2.6 18 -.4M-6 -1.6q5 -1.6 10 0"
            />
          </g>
        </Layer>
      </div>
      {names.map((who) => (
        <Athlete key={who} who={who} />
      ))}
    </Stage>
  );
}

function Athlete({ who }: { who: Crab }) {
  const group = who === "coach" || who === "little" ? "" : " crew";
  const turner = (BACKS.includes(who) || ASIDE.includes(who)) && group;
  return (
    <div className={`athlete ${who}${group}${turner ? " turner" : ""}`}>
      <svg viewBox="-24 -36 48 42">
        {/*
         * The same crab laid on the sand: the lamps are on the right and behind, so
         * what is higher falls farther to the left and nearer to the viewer.
         */}
        <g className="shade" transform="matrix(1 0 .62 -.34 0 0)">
          <Figure who={who} />
        </g>
        <Figure who={who} />
      </svg>
    </div>
  );
}

function Figure({ who }: { who: Crab }) {
  const band = who === "coach";
  return (
    <g className="turns">
      <g className="hops">
        {ASIDE.includes(who) ? (
          <>
            <g className="faces">
              <Front band={band} />
            </g>
            <g className="other">
              {/* The coach looks at the sea, the one opposite at the coach. */}
              <g transform={band ? undefined : "scale(-1 1)"}>
                <Side band={band} />
              </g>
            </g>
          </>
        ) : (
          <Front back={BACKS.includes(who)} />
        )}
      </g>
    </g>
  );
}

type Point = [number, number];
/** A leg cut out of paper: wide at the shell, a knee, a sharp end on the sand. */
function cut(...[[ax, ay], [kx, ky], [fx, fy]]: [Point, Point, Point]) {
  const wide = (x: number, y: number, by: number) => {
    const long = Math.hypot(x, y);
    return [(-y / long) * by, (x / long) * by] as const;
  };
  const [p, q] = wide(kx - ax, ky - ay, 1.35);
  const [u, v] = wide(fx - kx, fy - ky, 1.2);
  const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M${at(ax + p, ay + q)}L${at(kx + p, ky + q)}L${at(kx + u, ky + v)}L${at(fx, fy)}L${at(kx - u, ky - v)}L${at(kx - p, ky - q)}L${at(ax - p, ay - q)}Z`;
}
const LEGS: Record<"front" | "side", { one: string; two: string }> = {
  front: {
    one:
      cut([6, -9.4], [12.6, -13.2], [16.2, 0.6]) +
      cut([3.6, -7], [8, -7.4], [8.8, 2.8]),
    two: cut([5, -8], [10.8, -10.2], [12.8, 1.9]),
  },
  side: {
    one: cut([4, -8.4], [9.6, -12], [12.4, 0.8]),
    two: cut([2, -7], [5.6, -10], [6.6, 2.2]),
  },
};

/** Legs of one side: they run in turn or stand. */
function Legs({ side, of }: { side: "left" | "right"; of: keyof typeof LEGS }) {
  const { one, two } = LEGS[of];
  return (
    <g className={side} transform={side === "left" ? "scale(-1 1)" : undefined}>
      <g className="bends">
        <g transform="translate(5 -8)">
          <g className="lifts">
            <g transform="translate(-5 8)">
              <path className="rests limb" d={one + two} />
              <g className="runs">
                <path className="limb step" d={one} />
                <path className="limb step b" d={two} />
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

/** The same claw as by day: a fork, only one half of it opens. */
function Claw({
  side,
  x,
  y,
  flip = side === "left",
  far = false,
}: {
  side: "left" | "right";
  x: number;
  y: number;
  flip?: boolean;
  far?: boolean;
}) {
  const tone = far ? "limb" : "body";
  return (
    <g className={side}>
      <g transform={`translate(${x} ${y})${flip ? " scale(-1 1)" : ""}`}>
        <g className="claw">
          <path className="limb" d="M-1.3 .8L2.4 -5.4L5.4 -4L1.6 1.7Z" />
          <g transform="translate(4 -7)">
            <path
              className="limb finger"
              d="M-1.5 1.8Q-3.6 -2.8 -.9 -7.2L.5 -3.4L1.9 -.4Z"
            />
          </g>
          <path
            className={tone}
            d="M2 -4.6Q3.8 -1.9 6.8 -3.2Q10.4 -5.6 9.6 -10.8L7.5 -14.6L7.2 -11.2L5.3 -8Q2 -7.4 2 -4.6Z"
          />
          {!far && (
            <path className="specks" d="M5 -5.2h.1M7.4 -7.6h.1M8 -10.4h.1" />
          )}
        </g>
      </g>
    </g>
  );
}

const SHELLS = {
  front: {
    whole:
      "M-10.5 -11.4L-9.4 -14L-7.2 -14.9L-6.4 -16.2Q-3 -17.4 0 -17.2Q3.4 -17.3 6.3 -16L7.4 -14.8L9.3 -14.2L10.4 -11.2Q9 -7.6 5.4 -5.3Q2.6 -4.1 -.2 -4.3Q-3.4 -4.2 -5.8 -5.4Q-9.2 -7.8 -10.5 -11.4Z",
    under:
      "M-10 -10.2Q-5.4 -7.5 .4 -7.7Q5.6 -7.6 9.9 -10Q8.6 -7.3 5.4 -5.3Q2.6 -4.1 -.2 -4.3Q-3.4 -4.2 -5.8 -5.4Q-8.8 -7.4 -10 -10.2Z",
    lit: "M2.6 -17.2Q4.8 -16.8 6.3 -16L7.4 -14.8L9.3 -14.2L10.4 -11.2L9.2 -9.6Q8.8 -13.4 2.6 -17.2Z",
    band: "M-9.8 -13.2L-9.2 -14.1L-7.2 -14.9L-6.8 -15.6Q0 -17 6.9 -15.4L7.4 -14.8L9.3 -14.2L9.7 -13Q0 -16 -9.8 -13.2Z",
    specks:
      "M-6.4 -12.6h.1M-3.4 -14.2h.1M-1.2 -11.6h.1M2.2 -13.4h.1M4.6 -11.2h.1M-4.8 -10h.1M.6 -9.4h.1M6.6 -12.6h.1M-7.8 -10.8h.1",
  },
  side: {
    whole:
      "M-8.8 -10.8L-8.2 -13.4L-6.4 -14.6L-5.6 -15.9Q-2.8 -17.3 .4 -17.2Q4 -17 6.4 -15L7.8 -13.6L8.8 -10.6Q7.2 -6.8 3.8 -5Q.8 -4.1 -2.4 -4.6Q-7 -6 -8.8 -10.8Z",
    under:
      "M-8.4 -9.6Q-4 -7.4 .6 -7.6Q5 -7.7 8.4 -9.6Q6.8 -6.6 3.8 -5Q.8 -4.1 -2.4 -4.6Q-6.6 -5.8 -8.4 -9.6Z",
    lit: "M1.4 -17.1Q4.4 -16.8 6.4 -15L7.8 -13.6L8.8 -10.6L7.8 -8.9Q7.6 -13.6 1.4 -17.1Z",
    band: "M-8.6 -12.4L-8.2 -13.4L-6.4 -14.6L-6 -15.3Q.4 -17 6.8 -14.7L7.8 -13.6L8.2 -12.4Q0 -15.6 -8.6 -12.4Z",
    specks:
      "M-5.6 -12h.1M-3 -13.6h.1M-.8 -11h.1M2.4 -13h.1M4.8 -10.6h.1M-3.8 -9.6h.1M1 -9.2h.1M6 -12.4h.1",
  },
};

/** Flat, like everything here: the colour, the shade below, the light of a lamp. */
function Shell({ of, band }: { of: keyof typeof SHELLS; band: boolean }) {
  const { whole, under, lit, band: cloth, specks } = SHELLS[of];
  return (
    <>
      <path className="body" d={whole} />
      <path className="under" d={under} />
      <path className="lamplit" d={lit} />
      <path className="specks" d={specks} />
      {band && <path className="band" d={cloth} />}
    </>
  );
}

function Front({ band = false, back = false }) {
  const eyes = <path className="pupil" d="M-3 -19.6v.1M3 -19.6v.1" />;
  return (
    <>
      <Legs side="left" of="front" />
      <Legs side="right" of="front" />
      <g className="dips">
        <path
          className="body"
          d="M-4 -15.8L-4.7 -19.4Q-4.6 -21.4 -2.9 -21.3Q-1.3 -21.1 -1.5 -19.3L-2.2 -15.8ZM4 -15.8L4.7 -19.4Q4.6 -21.4 2.9 -21.3Q1.3 -21.1 1.5 -19.3L2.2 -15.8Z"
        />
        <Shell of="front" band={band} />
        {back ? <g className="faces">{eyes}</g> : eyes}
        <Claw side="left" x={-8.4} y={-11.4} />
        <Claw side="right" x={8.4} y={-11.4} />
      </g>
    </>
  );
}

/** Looks to the left: both claws are ahead, one is behind the shell. */
function Side({ band = false }) {
  return (
    <>
      <Legs side="left" of="side" />
      <Legs side="right" of="side" />
      <g className="dips">
        <Claw side="right" x={-7} y={-13} flip far />
        <path
          className="body"
          d="M-5 -14.8L-6.7 -18.8Q-6.9 -20.8 -5.2 -20.9Q-3.5 -20.8 -3.6 -18.9L-3 -15.4ZM-1.6 -15.8L-2.5 -19.4Q-2.5 -21.4 -.8 -21.4Q.8 -21.2 .6 -19.4L.4 -15.8Z"
        />
        <Shell of="side" band={band} />
        <path className="pupil" d="M-5.8 -19.2v.1M-1.4 -19.8v.1" />
        <Claw side="left" x={-5.4} y={-9} flip />
      </g>
    </>
  );
}
