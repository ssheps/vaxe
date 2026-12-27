import { Face, LeafHat, Profile } from "../scene/people";
import { Builder, type Look } from "./builder";
import { Crab } from "./crab";
import {
  LAYERS,
  MERMAID,
  actors,
  names,
  stand,
  type Friend,
} from "./day-path.ts";
import { Layer, Stage } from "./stage";
import "./day.css";

/**
 * The day: two have buried a friend in the sand and make a mermaid of him. The
 * newcomer builds the missing half of the fin, and the mermaid flaps the tail.
 */
export default function Day() {
  return (
    <Stage name="day" actors={actors}>
      {names.map((who) => (
        <Builder key={who} who={who} to={1} comes={false} look={looks[who]} />
      ))}
      <Builder who="hero" to={-1} comes look={looks.hero} />
      <div className="buried" style={{ zIndex: LAYERS.mermaid }}>
        <Layer>
          <g transform={stand(MERMAID)}>
            <g className="people">
              <Mermaid />
            </g>
            <Crab />
          </g>
        </Layer>
      </div>
    </Stage>
  );
}

const looks: Record<Friend | "hero", Look> = {
  girl: {
    coat: "#e0518a",
    hair: "#3a2b38",
    faces: (
      <>
        <Face />
        <LeafHat />
      </>
    ),
  },
  man: {
    coat: "#1f9c98",
    hair: "#241a2b",
    skin: "#c98a5c",
    faces: <Face />,
  },
  hero: { coat: "#f0642a", hair: "#2b2230" },
};

/** Lies on the back, the head on a pillow of sand, only one arm is free. */
function Mermaid() {
  return (
    <>
      <ellipse className="ground" cx="6" cy="3" rx="68" ry="7" />
      <path
        className="sand"
        d="M-70 3Q-70 -9 -58 -10Q-46 -11 -40 3Q-54 8 -70 3Z"
      />
      <g transform="translate(-51 -16)">
        <g className="laughs">
          <g transform="rotate(-52) translate(0 87)">
            <Profile looks={1} cropped>
              <path className="eyes" d="M4.2 -1.4v.1" />
            </Profile>
          </g>
        </g>
      </g>
      <g transform="translate(53 -8)">
        <g className="flaps">
          <path className="sand" d={HALF} transform="scale(-1 1)" />
          <path className="cut" d={VEINS} transform="scale(-1 1)" />
          <g className="grows">
            <path className="sand" d={HALF} />
            <path className="cut" d={VEINS} />
          </g>
        </g>
      </g>
      <path
        className="sand"
        d="M-45 3Q-46 -12 -36 -20Q-29 -25 -20 -22Q-10 -18 2 -19Q20 -21 34 -14Q46 -9 49 -14Q53 -17 57 -14Q58 -4 63 3Q10 10 -45 3Z"
      />
      <path
        className="sand dim"
        d="M-45 3Q-34 -5 0 -4Q36 -4 63 3Q10 10 -45 3Z"
      />
      <path
        className="cut"
        d="M3 -18.8Q7 -14 6 -9M12 -16q3.4 3.4 6.8 0M20 -15q3.4 3.4 6.8 0M28 -13q3 3 6 0M14 -9q3.4 3.4 6.8 0M22 -8.4q3.4 3.4 6.8 0M30 -7.6q3.4 3.4 6.8 0M38 -7q3 3 6 0"
      />
      <path className="shell-of-sea" d={shell(-29, -18)} />
      <path className="shell-of-sea" d={shell(-18, -16)} />
      <g transform="translate(-39 -15)">
        <g className="calls">
          <path className="free" d="M0 0V-15" />
          <circle className="skin" cy="-18.6" r="3" />
        </g>
      </g>
    </>
  );
}

/** One half of the fin, from the end of the tail up and aside. */
const HALF = "M-1 3Q7 -5 8 -14Q12 -28 28 -37Q15 -46 5 -36Q-1 -29 -2 -14Z";
const VEINS = "M5 -11Q8 -25 18 -34M2 -17Q3 -28 10 -36";
const shell = (x: number, y: number) =>
  `M${x} ${y + 3.6}L${x - 4.4} ${y - 0.6}Q${x - 3.6} ${y - 4.4} ${x} ${y - 4.4}Q${x + 3.6} ${y - 4.4} ${x + 4.4} ${y - 0.6}Z`;
