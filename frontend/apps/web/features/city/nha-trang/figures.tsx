import type { ReactNode } from "react";
import { Lying } from "./legs";
import "./figures.css";

/** Parts of those who bend, play and sit on the beach. */

/** First the mouth is round, and then they believe it. */
export function Startled() {
  return (
    <>
      <circle className="skin" cy="-87" r="7.8" />
      <path
        className="hair"
        d="M-8.4 -86Q-9 -96 0 -96.4Q9 -96 8.4 -86Q6 -91 2 -91.6Q-4 -92 -8.4 -86Z"
      />
      <path className="eyes" d="M-3 -86.6v.1M3 -86.6v.1" />
      <g className="wow">
        <ellipse className="mouth" cy="-82.4" rx="1.8" ry="2.3" />
        <path
          className="brows"
          d="M-4.8 -89.8q1.6 -1.3 3 -.5M4.8 -89.8q-1.6 -1.3 -3 -.5"
        />
      </g>
      <path className="mouth glee" d="M-3.6 -84.4Q0 -78.6 3.6 -84.4Z" />
    </>
  );
}

/** Shorts, a knee and a bare foot. */
export function BareLeg({
  side,
  sandal = false,
  lap = false,
}: {
  side: "a" | "b";
  sandal?: boolean;
  /** Sits with the back to the viewer. */
  lap?: boolean;
}) {
  return (
    <g transform={`translate(${side === "a" ? -4.2 : 4.2} -41)`}>
      <g className={"leg " + side}>
        <g className="thigh">
          <path className="legs" d="M0 0V15" />
          <g transform="translate(0 18)">
            <g className="shin">
              <path className="calf" d="M0 -1V18" />
              <path className="shoes" d="M0 20.4h.1" />
              {sandal && (
                <g className="worn" transform="translate(0 23)">
                  <Lying />
                </g>
              )}
            </g>
          </g>
          {/* From behind a bent thigh is nearer than the shin. */}
          {lap && <path className="legs lap" d="M0 0V15" />}
        </g>
      </g>
    </g>
  );
}

export function BareArm({
  side,
  x,
  children,
}: {
  side: "left" | "right";
  x: number;
  children?: ReactNode;
}) {
  return (
    <g transform={`translate(${x} -71)`}>
      <g className={side}>
        <g transform="translate(0 12)">
          <g className="hand">
            <path className="fore" d="M0 -1V12" />
            <circle className="palm" cy="16.5" r="2.9" />
            {children}
          </g>
        </g>
        <path className="sleeve" d="M0 0V11" />
      </g>
    </g>
  );
}
