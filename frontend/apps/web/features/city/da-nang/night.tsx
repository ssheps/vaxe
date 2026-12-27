import { Cat } from "./cat";
import { LITTER, actors } from "./night-path.ts";
import {
  Arm,
  Coat,
  LeafHat,
  Legs,
  Person,
  Shadows,
  SittingCat,
} from "../scene/people";
import { Scenery } from "../backdrop";
import { Company, Layer, Stage } from "./stage";
import "./night.css";

const COLOURS = ["#d98a3d", "#c9a546", "#b8633a", "#a9a552"];

/**
 * A sweeper comes out of the dark and drives the leaves along from lamp to lamp:
 * a swing of the broom, two steps, a swing. Then she rests on the bench, and the
 * cat that waited there moves up to her.
 */
export default function Night() {
  return (
    <Stage name="night" actors={actors}>
      <Company className="umbra">
        <Shadows of={[0]} id="night-shade" />
      </Company>
      {/* The bench stands on the ground, so a shadow goes behind it. */}
      <Scenery name="da-nang-night" className="bench" />
      <Layer>
        <g className="keeper">
          <g transform="scale(.5)">
            <g className="sits">
              <SittingCat />
            </g>
            <g className="walks cat">
              <g transform="scale(-1 1)">
                <Cat>
                  <path className="lids" d="M24.5 -34.5q2.2 1.8 4.4 0" />
                </Cat>
              </g>
            </g>
          </g>
        </g>
      </Layer>
      <Company className="sweeper">
        <Person coat="#e8743b" hair="#1d1a2c">
          <g className="busy">
            <Legs />
          </g>
          <g className="idles">
            <Legs />
          </g>
          <g className="sinks">
            <Torso />
          </g>
          <g className="sweeps">
            <Broom />
            <Arms />
          </g>
          <g className="away">
            <Broom />
            <Arms />
          </g>
          <g className="idles">
            <Broom />
            <g className="sinks">
              <Arms fingers />
            </g>
          </g>
        </Person>
      </Company>
      {/* The heap is always between her and the viewer. */}
      <Layer className="litter">
        {LITTER.map((_, i) => (
          <g key={i} className={`leaf l${i}`}>
            <path
              fill={COLOURS[(i * 3) % COLOURS.length]}
              d="M-5 .6Q-2.4 -4.4 4.8 -2.2L6.6 -2.6L5.4 -1Q3.4 4.2 -5 .6Z"
            />
          </g>
        ))}
      </Layer>
    </Stage>
  );
}

function Torso() {
  return (
    <>
      <path className="hair" d="M-8.8 -90Q-10 -78 -6 -75H6Q10 -78 8.8 -90Z" />
      <Coat />
      <path
        className="band"
        d="M-11.2 -64H11.2L11 -60.4H-11ZM-10.3 -47.5H10.3L10.1 -44H-10.1Z"
      />
      <circle className="skin" cy="-86.4" r="7.4" />
      <path className="eyes" d="M-2.8 -84.6v.1M2.8 -84.6v.1" />
      <path className="smile" d="M-2.4 -81.8Q0 -80 2.4 -81.8" />
      <LeafHat />
    </>
  );
}

/** A long bamboo broom: 0, 0 is where its twigs touch the ground. */
function Broom() {
  return (
    <g className="broom">
      <g className="handle">
        <path className="wood" d="M0 -17V-82" />
      </g>
      <g className="twigs">
        <path d="M-2 -20H2L9.5 -.6Q0 2.6 -9.5 -.6Z" />
        <path className="wood" d="M-2 -16.6H2" />
      </g>
    </g>
  );
}

function Arms({ fingers = false }: { fingers?: boolean }) {
  return (
    <>
      <Arm x={-9.6} className="left" />
      <Arm x={9.6} className="right" shaded>
        {fingers && (
          <g transform="translate(0 16.5)">
            <path className="fingers" d="M0 0V5.6" />
          </g>
        )}
      </Arm>
    </>
  );
}
