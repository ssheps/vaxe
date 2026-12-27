import type { ReactNode } from "react";
import {
  Arm,
  Coat,
  Nape,
  Person,
  Profile,
  Shadows,
  SleepingCat,
} from "../scene/people";
import { actors } from "./predawn-path.ts";
import { Company, Layer, Stage } from "./stage";
import "./predawn.css";

/**
 * The sky gets light behind the houses. Three neighbours do slow exercises with
 * fans, a newcomer with a fan comes up, gets a place, falls behind and catches
 * up. Then all four look at the dawn and walk away. The cat stretches.
 */
export default function Predawn() {
  return (
    <Stage name="predawn" actors={actors}>
      <Layer>
        <g className="keeper">
          <SleepingCat />
          <WakingCat />
        </g>
      </Layer>
      <Dancer who="lead" coat="#f1dfbd" hair="#b9b6c4">
        <circle className="hair" cy="-97.5" r="3.6" />
      </Dancer>
      <Dancer who="far" coat="#e9d3c4" hair="#6b433c" />
      <Dancer who="near" coat="#efe6d2" hair="#a7a5b8" />
      <Dancer who="guest" coat="#4fa58f" hair="#2a1c26" />
    </Stage>
  );
}

/** Seen from behind. Everything that hangs on the hips sways with them. */
function Dancer({
  who,
  coat,
  hair,
  children,
}: {
  who: string;
  coat: string;
  hair: string;
  children?: ReactNode;
}) {
  return (
    <Company className={who}>
      <Shadows of={[0]} id={`${who}-shade`} />
      <Person coat={coat} hair={hair}>
        <Leg side="a" />
        <Leg side="b" />
        <g className="torso">
          <g transform="translate(-9.6 -71)">
            <g className="arm a">
              <g transform="translate(9.6 71)">
                <Arm x={-9.6} className="left" />
              </g>
            </g>
          </g>
          <Arm x={9.6} className="right" shaded>
            <Fan />
          </Arm>
          <Coat />
          <g className="head">
            <g className="ahead">
              <Nape />
              {children}
            </g>
            <Profile looks={1} className="to-right" />
            <Profile looks={-1} className="to-left" />
          </g>
        </g>
      </Person>
    </Company>
  );
}

function Leg({ side }: { side: "a" | "b" }) {
  return (
    <g className={`foot-${side}`}>
      <g transform="translate(0 -41)">
        <g className={`leg ${side}`}>
          <path className="legs" d="M0 0V36" />
          <path className="shoes" d="M0 38.4h.1" />
        </g>
      </g>
    </g>
  );
}

/** Five blades on one pin, which is in the palm. */
function Fan() {
  return (
    <g className="fan">
      <path className="stick" d="M0 -2.4V18" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} className={`blade${i}`}>
          <path
            className={i % 2 ? "silk" : "silk bright"}
            d="M-1.6 6L-5 18.2Q0 20.6 5 18.2L1.6 6Q0 6.8 -1.6 6Z"
          />
          <path className="rib" d="M0 0V18.6" />
        </g>
      ))}
    </g>
  );
}

/** On four paws, the nose to the left. The chest goes down, the hips do not. */
function WakingCat() {
  return (
    <g className="walkers pet awake">
      <g className="limb a">
        <path className="paw-line" d="M0 0V16" />
      </g>
      <path className="paw-line" d="M10 -16V-2M15 -16V-2" />
      <g className="back">
        <path className="tail" d="M4 -4Q17 -9 13 -21T17 -35" />
        <path
          className="fur"
          d="M8 -4Q9 7 -2 6Q-14 3 -25 6Q-35 5 -34 -3Q-32 -9 -22 -8Q-8 -12 0 -11Q7 -10 8 -4Z"
        />
        <path
          className="fur"
          d="M-46 -8Q-47 -15 -44 -23L-37 -17H-32L-25 -22Q-22 -14 -25 -7Q-28 1 -36 1Q-44 0 -46 -8Z"
        />
      </g>
      <g className="limb b">
        <path className="paw-line" d="M0 0V16" />
      </g>
    </g>
  );
}
