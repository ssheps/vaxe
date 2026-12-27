import { Cat } from "./cat";
import { actors } from "./evening-path.ts";
import {
  Arm,
  Coat,
  Legs,
  Nape,
  Person,
  Profile,
  Shadows,
} from "../scene/people";
import { Company, Layer, Stage } from "./stage";
import "./evening.css";

/**
 * One friend waits by the lamp and waves, two more come from behind the bush.
 * The three walk away, talk with their hands near the lamps and laugh, until the
 * dark under the bridge hides them. Sometimes a cat runs by.
 */
export default function Evening() {
  return (
    <Stage name="evening" actors={actors}>
      <Company className="waits">
        <Shadows of={[-33]} id="waits-shade" />
        <Person x={-33} coat="#e2724a" hair="#241a33">
          <Legs />
          <g className="laugh">
            <Arm x={-9.6} className="arm a" />
            <Arm x={9.6} className="hail" shaded />
            <Coat />
            <Profile looks={1} />
          </g>
        </Person>
      </Company>
      <Company className="pair">
        <Shadows of={[0, 33]} id="pair-shade" />
        <Person coat="#4fa58f" hair="#1c1830">
          <Legs />
          <g className="laugh second">
            <Arm x={-9.6} className="arm a" />
            <Arm x={9.6} className="arm b" shaded />
            <Coat />
            <Nape className="alone" />
            <Profile looks={1} className="together" />
          </g>
        </Person>
        <Person x={33} coat="#f1dfbd" hair="#3b2430">
          <Legs />
          <Arm x={-9.6} className="tell a" />
          <Arm x={9.6} className="tell b" shaded />
          <Coat />
          <Profile looks={-1} />
        </Person>
      </Company>
      <Layer className="cat-run">
        <g className="runner cat">
          {/* The shadow is the same cat laid on the ground, paw to paw. */}
          <g className="cat-cast">
            <Cat />
          </g>
          <ellipse className="touch" rx="20" ry="2.2" />
          <Cat />
        </g>
      </Layer>
    </Stage>
  );
}
