import type { ReactNode } from "react";
import {
  Arm,
  BentLeg,
  Coat,
  Fade,
  Legs,
  Nape,
  Person,
  Profile,
  Shadow,
  Swinging,
} from "../scene/people";
import { Company } from "./stage";

export type Look = {
  coat: string;
  hair: string;
  skin?: string;
  /** To the viewer: the hands and the knees are in front of the body. */
  faces?: ReactNode;
  /** A knot or a tail on the head, seen from the side. */
  more?: ReactNode;
};

/**
 * Squats and works with sand; the movement is made by art/squat.mjs.
 * One who comes has two bodies in one place: one walks, the other one builds.
 */
export function Builder({
  who,
  to,
  comes,
  look: { coat, hair, skin, faces, more },
}: {
  who: string;
  /** On which side of the body the work is. */
  to: 1 | -1;
  comes: boolean;
  look: Look;
}) {
  const head = faces ?? (
    <Profile looks={to} cropped={!more}>
      <path className="eyes" d="M4.2 -1.4v.1" />
      {more}
    </Profile>
  );
  const own = {
    left: { x: -9.6, className: "left", shaded: !!faces },
    right: { x: 9.6, className: "right", shaded: !faces },
  };
  const grain = <path className="grain" d="M-5 17Q-5 12 0 12Q5 12 5 17Z" />;
  const arms = (
    <g className="sinks">
      <Arm {...own.left}>{to < 0 && grain}</Arm>
      <Arm {...own.right}>{to > 0 && grain}</Arm>
    </g>
  );
  const legs = (
    <>
      <BentLeg side="a" x={-4.2} />
      <BentLeg side="b" x={4.2} />
    </>
  );
  return (
    <Company className={`${who} ${comes ? "comes" : "stays"}`}>
      <Fade id={`${who}-shade`} />
      <g className="casts">
        <Shadow fill={`${who}-shade`} />
      </g>
      <Person coat={coat} hair={hair} {...(skin && { skin })}>
        <g className="works">
          {!faces && legs}
          {!faces && arms}
          <g className="sinks">
            <Coat />
            <g className="head">{head}</g>
          </g>
          {faces && legs}
          {faces && arms}
        </g>
        {comes && (
          <g className="walks">
            <Legs />
            <Swinging side={-1}>
              <Arm {...own.left} />
            </Swinging>
            <Swinging side={1}>
              <Arm {...own.right} />
            </Swinging>
            <Coat />
            <g className="head">
              <g className="ahead">
                <Nape />
                {more && <circle className="hair" cy="-97" r="3.8" />}
              </g>
              <g className="aside">{head}</g>
            </g>
          </g>
        )}
      </Person>
    </Company>
  );
}
