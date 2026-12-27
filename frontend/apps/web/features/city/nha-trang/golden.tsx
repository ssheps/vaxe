import { Fragment, useState, type CSSProperties } from "react";
import {
  CASTLE,
  FLOORS,
  casts,
  crowd,
  crowds,
  grown,
  layer,
  names,
  side,
  spots,
  stand,
  type Who,
} from "./golden-path.ts";
import { UNIT } from "../scene/camera.ts";
import { Face, LeafHat } from "../scene/people";
import { Builder, type Look } from "./builder";
import { Crab } from "./crab";
import { Layer, Stage } from "./stage";
import "./golden.css";

/**
 * Before sunset people on the beach build Tram Huong Tower of sand. The fewer
 * minutes are left, the more builders there are and the higher the tower is;
 * every time one more comes up, watches and squats down to help.
 */
export default function Golden({ left }: { left: number }) {
  // Nobody appears out of the air while the guest looks: the company changes for
  // those who open the page or come back to it.
  const [last, set] = useState({ left, part: crowd(left) });
  if (last.left !== left)
    set({
      left,
      part: Math.abs(last.left - left) > 2 ? crowd(left) : last.part,
    });
  const { part } = last;
  const { stay, comes } = crowds[part] ?? { stay: names, comes: "last" };
  // The tower keeps to the builders who are drawn, not to the clock alone.
  const share = crowd(left) === part ? grown(left) : 1;
  const top = (FLOORS[part] ?? 97) * share;
  return (
    <Stage key={part} name="golden" actors={casts[part] ?? []}>
      {names
        .filter((who) => who === comes || stay.includes(who))
        .map((who) => (
          <Fragment key={who}>
            {looks[who].heap && <Heap who={who} grows={who === comes} />}
            <Builder
              who={who}
              to={side[who]}
              comes={who === comes}
              look={looks[who]}
            />
          </Fragment>
        ))}
      <div
        className="tower"
        style={{ zIndex: layer(CASTLE), "--top": top } as CSSProperties}
      >
        <Layer>
          <g transform={stand(CASTLE, UNIT)}>
            <Tower part={part} share={share} />
            <Crab />
          </g>
        </Layer>
      </div>
    </Stage>
  );
}

const looks: Record<
  Who,
  Look & {
    /** The own little tower beside the big one. */
    heap?: boolean;
  }
> = {
  first: {
    coat: "#1f9c98",
    hair: "#2b1f33",
    faces: (
      <>
        <circle className="hair" cx="5.4" cy="-97" r="4" />
        <Face />
      </>
    ),
  },
  hero: { coat: "#f0642a", hair: "#2b2230" },
  mate: { coat: "#5a50a8", hair: "#241a2b", heap: true },
  aunt: {
    coat: "#f6ead0",
    hair: "#3a2b38",
    heap: true,
    faces: (
      <>
        <Face />
        <LeafHat />
      </>
    ),
  },
  last: {
    coat: "#d6457a",
    hair: "#b8642f",
    skin: "#f0bd98",
    more: <circle className="hair" cx="-3.4" cy="-10.4" r="3.8" />,
    heap: true,
  },
};

/** The own little tower. It stands where it is when its builder goes away. */
function Heap({ who, grows }: { who: Who; grows: boolean }) {
  const { x, z } = spots[who];
  const at = { x: x + side[who] * 35 * UNIT, z };
  return (
    <div
      className={"tower heap" + (grows ? " grows" : "")}
      style={{ zIndex: layer(spots[who]) }}
    >
      <Layer>
        <g transform={stand(at, UNIT)}>
          <g className="sands">
            <ellipse className="ground" rx="15" ry="3" />
            <path
              className="sand"
              d="M-10 1L-7 -20Q0 -23 7 -20L10 1Q0 4 -10 1Z"
            />
            <path className="sand dim" d="M-10 1L-7 -20L-3 -21L-4 2Z" />
            <path className="cut" d="M-5 -13H5M-5.6 -7H5.6" />
          </g>
        </g>
      </Layer>
    </div>
  );
}

/** The petals of Tram Huong, floor after floor. */
function Tower({ part, share }: { part: number; share: number }) {
  return (
    <>
      <ellipse className="ground" cx="-6" cy="2" rx="42" ry="7.4" />
      <path
        className="sand dim"
        d="M-34 3Q-28 -8 -14 -7H14Q28 -8 34 3Q0 11 -34 3Z"
      />
      <g transform={`scale(1.35 ${(1.35 * share).toFixed(3)})`}>
        {part > 1 && (
          <>
            <path
              className="sand"
              d="M0 -72Q1 -66 3 -61Q5 -54 3.4 -46H-3.4Q-5 -54 -3 -61Q-1 -66 0 -72Z"
            />
            <path
              className="sand dim"
              d="M0 -72Q-1 -66 -3 -61Q-5 -54 -3.4 -46H-.6Q-2 -58 0 -72Z"
            />
          </>
        )}
        {part > 0 && (
          <>
            <path
              className="sand"
              d="M-9 -28Q-12 -42 -6.6 -52L-3 -46L0 -56L3 -46L6.6 -52Q12 -42 9 -28Z"
            />
            <path
              className="sand dim"
              d="M-9 -28Q-12 -42 -6.6 -52L-3 -46Q-6 -38 -4 -28Z"
            />
            <path className="cut" d="M-3.6 -42V-32M.4 -45V-32M4.4 -42V-32" />
          </>
        )}
        <path
          className="sand"
          d="M4 1Q17 0 20 -15Q21 -29 13 -39Q5 -30 2 -14Z"
        />
        <path
          className="sand dim"
          d="M-4 1Q-17 0 -20 -15Q-21 -29 -13 -39Q-5 -30 -2 -14Z"
        />
        <path
          className="sand"
          d="M-10 2Q-14 -20 0 -40Q14 -20 10 2Q0 4 -10 2Z"
        />
        <path
          className="sand dim"
          d="M-10 2Q-14 -20 0 -40Q-7 -20 -4 2.8Q-8 2.6 -10 2Z"
        />
        <path className="door" d="M-4.4 3Q-6 -12 0 -23Q6 -12 4.4 3Z" />
      </g>
    </>
  );
}
