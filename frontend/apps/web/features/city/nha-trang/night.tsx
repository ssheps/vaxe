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
import { Front, Side } from "./flat-crab";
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
    <div
      className={`athlete flat-crab ${who}${group}${turner ? " turner" : ""}`}
    >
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
