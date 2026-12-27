import type { ReactNode } from "react";
import {
  Arm,
  Coat,
  Face,
  LeafHat,
  Legs,
  Nape,
  Person,
  Profile,
  SleepingCat,
  Swinging,
} from "../scene/people";
import { Company, Layer, Stage } from "./stage";
import { actors } from "./sunrise-path.ts";
import "./sunrise.css";

/**
 * Two people from an early flight wait on the bench until their rooms are ready.
 * A neighbour on her way from the market gives them bánh mì and goes on. They
 * have breakfast, the cat on the packs smells it, a girl runs past and waves.
 */
export default function Sunrise() {
  return (
    <Stage name="sunrise" actors={actors}>
      <div className="passage">
        <Company className="runner">
          <Runner />
        </Company>
        <Company className="neighbour">
          <Neighbour />
        </Company>
        <Layer className="people sitting">
          <Seat x={752} className="first" coat="#5a6fb0" hair="#2b2230">
            <path className="strings" d="M-2.4 -75V-66M2.4 -75V-67.5" />
          </Seat>
          <Seat
            x={782.5}
            className="second"
            coat="#f3e6cf"
            hair="#8a4a2f"
            skin="#f0bd98"
            behind={
              <path
                className="hair"
                d="M-8.6 -89Q-11.4 -76 -8.4 -69H8.4Q11.4 -76 8.6 -89Z"
              />
            }
          >
            <path className="strings" d="M-11.2 -60H11.2M-10.9 -54H10.9" />
          </Seat>
        </Layer>
        <Layer className="packs">
          <Packs />
          <g transform="translate(731 314.6) scale(.44)">
            <SleepingCat>
              <path className="watches" d="M-21 -8.4v.1M-13 -8.4v.1" />
            </SleepingCat>
          </g>
        </Layer>
        <Layer className="breakfast">
          {[0, 1].map((i) => (
            <g key={i} className={`bread b${i}`}>
              <g className="bitten">
                <path className="crust" d="M0 -.4V9.9" />
                <path className="filling" d="M1.1 -1V10.5" />
                <path className="shine" d="M-1 .6V4M-1 5.6V8.6" />
              </g>
            </g>
          ))}
        </Layer>
        {/* What is in the bag is behind its front side. */}
        <Company className="bag">
          <Bag />
        </Company>
      </div>
    </Stage>
  );
}

/** Faces the viewer, the hands are in front of the body. */
function Seat({
  x,
  className,
  coat,
  hair,
  skin,
  behind,
  children,
}: {
  x: number;
  className: string;
  coat: string;
  hair: string;
  skin?: string;
  behind?: ReactNode;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${x} 342.65) scale(.9373)`}>
      <g className={className}>
        <Person coat={coat} hair={hair} {...(skin && { skin })}>
          <Legs />
          <g className="sinks">
            {behind}
            <Coat />
            {children}
            {/* The thighs point to the viewer: only the knees are seen. */}
            <path className="knees" d="M-5.6 -38.6v2M5.6 -38.6v2" />
            <g className="ahead">
              <Face />
            </g>
            {([-1, 1] as const).map((looks) => (
              <Profile
                key={looks}
                looks={looks}
                className={looks < 0 ? "to-left" : "to-right"}
                cropped={!behind}
              >
                <path className="eyes" d="M4.2 -1.4v.1" />
              </Profile>
            ))}
            <Arm x={-9.6} className="left" />
            <Arm x={9.6} className="right" shaded />
          </g>
        </Person>
      </g>
    </g>
  );
}

function Neighbour() {
  return (
    <Person coat="#c4466f" hair="#8d8797">
      <Legs />
      <g className="sinks">
        <Coat />
        <path
          className="flowers"
          d="M-7 -66v.1M1 -62v.1M7.4 -67v.1M-3.4 -55v.1M5 -52v.1M-7.6 -46v.1M.6 -44v.1M7.6 -43.6v.1"
        />
        <g className="greets">
          <path
            className="hair"
            d="M-8.4 -92V-86.4Q-8.4 -84 -6 -84V-92ZM8.4 -92V-86.4Q8.4 -84 6 -84V-92Z"
          />
          <circle className="skin" cy="-85.8" r="7.8" />
          <g className="gaze">
            <path className="eyes" d="M-2.8 -84.6v.1M2.8 -84.6v.1" />
            <path className="smile" d="M-2.6 -81.8Q0 -79.4 2.6 -81.8" />
          </g>
          <LeafHat />
        </g>
        <Arm x={-9.6} className="left" />
        <Swinging side={1}>
          <Arm x={9.6} className="right" shaded />
        </Swinging>
      </g>
    </Person>
  );
}

/** A shopping bag on two wheels. */
function Bag() {
  return (
    <g>
      <ellipse className="touch" cx="-20" rx="10" ry="1.8" />
      <path
        className="frame"
        d="M-26 -3V-40L-20 -47.4H-13.6M-14 -3V-40L-19 -47.4"
      />
      <path className="wheels" d="M-27 -4.4V-2.4M-13 -4.4V-2.4" />
      <path
        className="cloth"
        d="M-29 -42Q-20 -44.6 -11 -42L-11.8 -8Q-20 -6 -28.2 -8Z"
      />
      <path
        className="checks"
        d="M-28.8 -33H-11.2M-28.6 -24H-11.4M-28.4 -15H-11.6M-24 -43V-7.4M-16 -43V-7.4"
      />
      <path
        className="greens"
        d="M-27 -42Q-31 -50 -28 -54Q-25 -50 -24.6 -43M-26 -42Q-25 -52 -21.6 -53Q-22 -48 -23 -43Z"
      />
    </g>
  );
}

/** Two backpacks lean on each other, the straps hang at the sides. */
function Packs() {
  return (
    <>
      <ellipse className="touch" cx="721" cy="346" rx="25" ry="2.8" />
      <Pack at="711 345.6" className="a" turn={-4} />
      <Pack at="731 346.4" className="b" turn={2} />
    </>
  );
}

function Pack({
  at,
  className,
  turn,
}: {
  at: string;
  className: string;
  turn: number;
}) {
  return (
    <g transform={`translate(${at}) rotate(${turn})`} className={className}>
      <path
        className="belt"
        d="M-8.6 -23Q-14.4 -16 -11 -4M8.6 -23Q14.4 -16 11 -4"
      />
      <path className="belt" d="M-3 -31.4Q-3 -35 0 -35Q3 -35 3 -31.4" />
      <path
        className="pack"
        d="M-9.4 -1Q-11 -10 -9.6 -21Q-8.6 -32 0 -32Q8.6 -32 9.6 -21Q11 -10 9.4 -1Q0 1.4 -9.4 -1Z"
      />
      <path
        className="flap"
        d="M-9.7 -20Q-8.6 -32 0 -32Q8.6 -32 9.7 -20Q0 -15.6 -9.7 -20Z"
      />
      <path
        className="pouch"
        d="M-6.4 -11.6Q0 -13.4 6.4 -11.6L6.6 -3Q0 -1.4 -6.6 -3Z"
      />
      <path className="buckle" d="M0 -20V-14.6" />
    </g>
  );
}

/** From behind: the knees go up in turn, the elbows are bent. */
function Runner() {
  return (
    <Person coat="#1f9aa6" hair="#e3b45c" skin="#f1bd98">
      <Legs />
      <g className="lifts">
        <Arm x={-9.6} className="pumps left" />
        <Swinging side={1}>
          <Arm x={9.6} className="pumps right" shaded />
        </Swinging>
        <Coat />
        <path className="stripes" d="M-9.4 -67L-8.2 -40M9.4 -67L8.2 -40" />
        <g className="ahead">
          <Nape />
        </g>
        <Profile looks={1} className="to-right" />
        <g transform="translate(0 -91)">
          <path
            className="hair tail"
            d="M-1.6 0Q-5.6 9 -2.6 19Q0 22 2.6 19Q5.6 9 1.6 0Z"
          />
        </g>
      </g>
    </Person>
  );
}
