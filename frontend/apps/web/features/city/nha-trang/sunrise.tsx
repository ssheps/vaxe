import type { ReactNode } from "react";
import {
  Arm,
  Coat,
  Face,
  Fade,
  LeafHat,
  Nape,
  Person,
  Profile,
  Shadow,
  Swinging,
} from "../scene/people";
import { Crab } from "./crab";
import { Lying, ShortLeg, Slipper } from "./legs";
import { Company, Layer, Stage } from "./stage";
import { HELD, actors, names } from "./sunrise-path.ts";
import "./sunrise.css";

/**
 * Sunrise: the newcomer stands in the sea up to his trunks and does not dare to go
 * on. When he does, a crab tries to take his sandal, but drops it and runs.
 */
export default function Sunrise() {
  return (
    <Stage name="sunrise" actors={actors}>
      {names.map((who) => (
        <Company key={who} className={who}>
          <Bather who={who}>
            <Person {...looks[who].person}>
              <g className="bobs">
                {!looks[who].faces && <Arms />}
                <Coat />
                <g className="head">{looks[who].head}</g>
                {looks[who].faces && <Arms />}
              </g>
            </Person>
          </Bather>
        </Company>
      ))}
      <Company className="hero">
        <Fade id="hero-shade" />
        <g className="casts">
          <Shadow fill="hero-shade" />
        </g>
        <Bather who="hero">
          <Person coat="#f0642a" hair="#2b2230">
            <g className="stance">
              <ShortLeg x={-4.2} side="a" />
              <ShortLeg x={4.2} side="b" />
            </g>
            <Swinging side={-1}>
              <Arm x={-9.6} className="left" />
            </Swinging>
            <Swinging side={1}>
              <Arm x={9.6} className="right" shaded />
            </Swinging>
            <Coat />
            <g className="head">
              <g className="ahead">
                <Nape />
              </g>
              <g className="seaward">
                <Turned to={-1} />
              </g>
              <g className="landward">
                <Turned to={1} />
              </g>
            </g>
          </Person>
        </Bather>
        <path className="crest" d="M-15 .8Q-8 -4.6 0 -1Q8 -4.6 15 .8" />
        <g className="drops">
          <path
            className="drop"
            d="M-17 -7v.1M-11 -17v.1M-23 -15v.1M17 -7v.1M12 -18v.1M23 -14v.1"
          />
          <path className="crown" d="M-13 1Q-18 -6 -19 -12M13 1Q18 -6 19 -12" />
        </g>
      </Company>
      <div className="sand">
        <Layer>
          <g className="sandals">
            <g transform="translate(-4.2 0)">
              <Slipper side="a" />
            </g>
            <g transform="translate(4.2 0)">
              <Slipper side="b" />
            </g>
          </g>
          <g className="dropped">
            <g transform={`translate(${-HELD} 0)`}>
              <Lying />
            </g>
          </g>
          <Crab>
            <g className="loot">
              <g
                transform={`translate(${-HELD / BIG} -1) rotate(-12) scale(${1 / BIG})`}
              >
                <Lying />
              </g>
            </g>
          </Crab>
        </Layer>
      </div>
    </Stage>
  );
}

const looks = {
  far: {
    person: { coat: "#2f8f95", hair: "#d9d5dc" },
    faces: false,
    head: <Turned to={1} />,
  },
  aunt: {
    person: { coat: "#d6457a", hair: "#3a2b38" },
    faces: true,
    head: (
      <>
        <Face />
        <LeafHat />
      </>
    ),
  },
  near: {
    person: { coat: "#5a50a8", hair: "#e9b13b" },
    faces: false,
    head: <Turned to={1} />,
  },
};

function Turned({ to }: { to: 1 | -1 }) {
  return (
    <Profile looks={to} cropped>
      <path className="eyes" d="M4.2 -1.4v.1" />
    </Profile>
  );
}

/** A crab is drawn this much bigger, but the sandal in its claw is not. */
const BIG = 1.15;

function Arms() {
  return (
    <>
      <Arm x={-9.6} className="left" />
      <Arm x={9.6} className="right" shaded />
    </>
  );
}

/** Goes down into the water: what is under its surface is not drawn. */
function Bather({ who, children }: { who: string; children: ReactNode }) {
  return (
    <>
      <clipPath id={`${who}-above`}>
        <path d="M-70 -150H70V1.6H-70Z" />
      </clipPath>
      <g clipPath={`url(#${who}-above)`}>
        <g className="wades">{children}</g>
      </g>
      <g className="ring">
        <ellipse className="ripple" rx="15" ry="3" />
        <ellipse className="ripple wide" rx="15" ry="3" />
      </g>
    </>
  );
}
