import { Coat, Fade, Person, Profile, Shadow } from "../scene/people";
import { BareArm, BareLeg, Startled } from "./figures";
import { Cast, Front } from "./flat-crab";
import {
  actors,
  crabs,
  names,
  type Crab as CrabName,
  type Who,
} from "./predawn-path.ts";
import { Company, Layer, Stage } from "./stage";
import "./predawn.css";

/**
 * The lamps are still on. Four friends train on the sand, and four crabs run out of
 * the bush, stand in the first row and repeat everything. But in a crab walk it is
 * the people who repeat.
 */
export default function Predawn() {
  return (
    <Stage name="predawn" actors={actors}>
      <div className="warmup">
        {names.map((who) => (
          <Friend key={who} who={who} />
        ))}
        <Layer className="guests">
          {crabs.map((who) => (
            <g key={who} className={`guest flat-crab ${who}`}>
              <Cast>
                <Body who={who} />
              </Cast>
              <Body who={who} />
            </g>
          ))}
        </Layer>
      </div>
    </Stage>
  );
}

const LOOKS: Record<Who, { coat: string; hair: string; skin?: string }> = {
  tea: { coat: "#1f9c98", hair: "#b8642f", skin: "#f0bd98" },
  she: { coat: "#f6ead0", hair: "#3a2b38" },
  five: { coat: "#f7c52f", hair: "#1d1626", skin: "#a9683f" },
  hero: { coat: "#f0642a", hair: "#2b2230" },
};

function Friend({ who }: { who: Who }) {
  const bun = who === "tea";
  const bob = who === "she";
  const side = (looks: 1 | -1) => (
    <Profile
      looks={looks}
      className={looks > 0 ? "to-right" : "to-left"}
      cropped={!bob}
    >
      <path className="headband" d="M-9 -2.6Q0 -5.2 6.5 -5.2" />
      <path className="eyes" d="M4.2 -1.4v.1" />
      {bun && <circle className="hair" cx="-4" cy="-10" r="3.8" />}
    </Profile>
  );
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
          <Coat />
          <g className="nods">
            {side(1)}
            {side(-1)}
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
              <path className="headband" d="M-8.3 -89.8Q0 -93.6 8.3 -89.8" />
            </g>
          </g>
          {bun && (
            <path className="idea" d="M-9 -103l-5 -6M0 -106v-8M9 -103l5 -6" />
          )}
        </g>
        <g className="sitting">
          <BareLeg side="a" />
          <BareLeg side="b" />
        </g>
        <g className="torso">
          <BareArm side="left" x={-9.6} />
          <BareArm side="right" x={9.6} />
        </g>
      </Person>
    </Company>
  );
}

/** The little one can fall on its back: it turns about the middle of the shell. */
function Body({ who }: { who: CrabName }) {
  return (
    <g className="hops">
      {who === "little" ? (
        <g transform="translate(0 -9)">
          <g className="flips">
            <g transform="translate(0 9)">
              <Front />
            </g>
          </g>
        </g>
      ) : (
        <Front />
      )}
    </g>
  );
}
