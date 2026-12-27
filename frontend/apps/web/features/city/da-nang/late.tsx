import type { ReactNode } from "react";
import { actors } from "./late-path.ts";
import {
  Arm,
  Coat,
  Fade,
  Nape,
  Person,
  Profile,
  Shadow,
  Swinging,
} from "../scene/people";
import { Company, Layer, Stage } from "./stage";
import "./late.css";

/**
 * Two hours before sunset three kick a feather shuttlecock (đá cầu). It flies off
 * to a girl who passes by, she kicks it on the bench, the cat pats it. They call
 * her, the ring gets bigger. Then she waves and goes on.
 */
export default function Late() {
  return (
    <Stage name="late" actors={actors}>
      <div className="passage">
        <Player who="far" coat="#e8623a" hair="#2b2230" faces>
          <circle className="skin" cy="-87" r="7.8" />
          <path
            className="hair"
            d="M-8.4 -86Q-9 -96 0 -96.4Q9 -96 8.4 -86Q6 -91 2 -91.6Q-4 -92 -8.4 -86Z"
          />
          <g className="gaze">
            <path className="eyes" d="M-3 -86.4v.1M3 -86.4v.1" />
            <path className="smile" d="M-2.8 -83Q0 -80.2 2.8 -83" />
          </g>
        </Player>
        <Player who="west" coat="#4d4a9e" hair="#241a2b">
          <Profile looks={1} cropped>
            <path className="eyes" d="M4.2 -1.4v.1" />
          </Profile>
        </Player>
        <Player who="east" coat="#f4ead2" hair="#7b776f">
          <Profile looks={-1} cropped>
            <path className="eyes" d="M4.2 -1.4v.1" />
          </Profile>
        </Player>
        <Player who="guest" coat="#d6457a" hair="#b8642f" skin="#f0bd98" packed>
          <g className="ahead">
            <Nape />
            <circle className="hair" cy="-97" r="3.8" />
          </g>
          {([1, -1] as const).map((looks) => (
            <Profile
              key={looks}
              looks={looks}
              className={looks > 0 ? "to-right" : "to-left"}
              cropped
            >
              <path className="eyes" d="M4.2 -1.4v.1" />
              <circle className="hair" cx="-3.4" cy="-10.4" r="3.8" />
            </Profile>
          ))}
        </Player>
        <Layer className="game">
          <g className="shuttle">
            <g className="rises">
              <g className="turns">
                <path
                  className="feathers"
                  d="M-1.4 -2.6L-5 -12.6Q-3 -14.4 -1.7 -12.8Q0 -15 1.7 -12.8Q3 -14.4 5 -12.6L1.4 -2.6Z"
                />
                <path
                  className="quills"
                  d="M-.8 -3L-2.6 -11.4M.8 -3L2.6 -11.4"
                />
                <path className="rubber" d="M-1.6 -1.3H1.6" />
              </g>
            </g>
          </g>
        </Layer>
        <Layer className="keeper">
          <WatchingCat />
        </Layer>
      </div>
    </Stage>
  );
}

/** Kicks with the leg that is nearer to the others. */
function Player({
  who,
  coat,
  hair,
  skin,
  faces = false,
  packed = false,
  children,
}: {
  who: string;
  coat: string;
  hair: string;
  skin?: string;
  /** To the viewer, the hands are in front of the body. */
  faces?: boolean;
  packed?: boolean;
  children: ReactNode;
}) {
  const arms = (
    <>
      <Swinging side={-1}>
        <Arm x={-9.6} className="left" shaded={faces} />
      </Swinging>
      <Swinging side={1}>
        <Arm x={9.6} className="right" shaded={!faces} />
      </Swinging>
    </>
  );
  const kicks = who === "west" ? 1 : -1;
  const kicking = <Kicking x={4.2 * kicks} side={kicks > 0 ? "b" : "a"} />;
  return (
    <Company className={who}>
      <Fade id={`${who}-shade`} />
      <g className="casts">
        <Shadow fill={`${who}-shade`} />
      </g>
      <Person coat={coat} hair={hair} {...(skin && { skin })}>
        <g className="leans">
          <g className="stance">
            {!faces && kicking}
            <g transform={`translate(${-4.2 * kicks} -41)`}>
              <g className={"leg " + (kicks > 0 ? "a" : "b")}>
                <path className="legs" d="M0 0V36" />
                <path className="shoes" d="M0 38.4h.1" />
              </g>
            </g>
            {faces && kicking}
          </g>
          <g className="sinks">
            <g className="bends">
              {!faces && arms}
              <Coat />
              {packed && <Pack />}
              <g className="head">{children}</g>
              {faces && arms}
            </g>
          </g>
        </g>
      </Person>
    </Company>
  );
}

function Kicking({ x, side }: { x: number; side: "a" | "b" }) {
  return (
    <g transform={`translate(${x} -41)`}>
      <g className={"leg " + side}>
        <g className="thigh">
          <path className="legs" d="M0 0V18" />
          <g transform="translate(0 18)">
            <g className="shin">
              <path className="legs" d="M0 0V18" />
              <path className="shoes" d="M0 20.4h.1" />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

/** A small one, on both shoulders. */
function Pack() {
  return (
    <>
      <path className="straps" d="M-6.6 -76V-66M6.6 -76V-66" />
      <path
        className="pack"
        d="M-7.4 -46Q-8.6 -56 -7.6 -66Q-6.4 -72.6 0 -72.6Q6.4 -72.6 7.6 -66Q8.6 -56 7.4 -46Q0 -44 -7.4 -46Z"
      />
      <path className="pocket" d="M-5.4 -55.4Q0 -57 5.4 -55.4" />
    </>
  );
}

/** From behind, on the bench: the head follows the game, the tail hangs down. */
function WatchingCat() {
  return (
    <g transform="translate(765 320.6) scale(.44)">
      <g className="walkers pet">
        <ellipse className="cat-shadow" cx="6" rx="17" ry="2.6" />
        <g className="pats">
          <g className="reaches">
            <path className="paw-line" d="M0 0V17" />
          </g>
          <path
            className="fur"
            d="M-13 0Q-16 -14 -9 -27Q-5 -34 0 -34Q5 -34 9 -27Q16 -14 13 0Q0 2.6 -13 0Z"
          />
          <path
            className="stripes"
            d="M-6 -24Q0 -21.4 6 -24M-7.6 -17Q0 -14 7.6 -17"
          />
          <g className="watches">
            <path
              className="fur"
              d="M-11.6 -39Q-13 -48 -10.6 -56L-4.4 -50H4.4L10.6 -56Q13 -48 11.6 -39Q9 -30 0 -30Q-9 -30 -11.6 -39Z"
            />
            <path
              className="stripes"
              d="M-4 -48.6V-43M0 -49.4V-42M4 -48.6V-43"
            />
          </g>
        </g>
        <g className="hangs">
          <path className="tail" d="M0 0Q8 6 5 16T11 29" />
        </g>
      </g>
    </g>
  );
}
