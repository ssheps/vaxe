import type { ReactNode } from "react";
import { Layer, Stage as Living, type Actor } from "../scene/stage";

export { Company, Layer, type Actor } from "../scene/stage";

/**
 * The east bank of the Han in Da Nang looking north, the Dragon Bridge and Son
 * Tra behind it. art/da-nang.mjs draws the place.
 */
export function Stage({
  name,
  actors,
  lights,
  children,
}: {
  name: string;
  actors: Actor[];
  /** What shines in the picture itself, behind the water and the people. */
  lights?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Living
      city="da-nang"
      name={name}
      actors={actors}
      back={
        <>
          {lights}
          <Layer className="gleam">
            <path d="M604 224h22M560 238h15M642 219h13M585 256h18M532 226h12" />
          </Layer>
          <Layer className="gleam later">
            <path d="M622 232h14M574 246h20M660 214h12M546 262h13M598 215h16" />
          </Layer>
        </>
      }
    >
      {children}
    </Living>
  );
}
