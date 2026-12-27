/** Short trousers and a foot that is bare or in a sandal. */
export function ShortLeg({ x, side }: { x: number; side: "a" | "b" }) {
  return (
    <g transform={`translate(${x} -41)`}>
      <g className={"leg " + side}>
        <path className="calf" d="M0 14V36" />
        <path className="legs" d="M0 0V15" />
        <path className="shoes" d="M0 38.4h.1" />
        <g transform="translate(0 41)">
          <Slipper side={side} />
        </g>
      </g>
    </g>
  );
}

/**
 * On the foot, on the sand and in a claw it is the same thing of the same size:
 * otherwise it seems to vanish when somebody steps into it.
 */
export function Slipper({ side }: { side: "a" | "b" }) {
  return (
    <g className={"slipper " + side}>
      <g transform={`translate(${side === "a" ? -OUTWARD : OUTWARD} 0)`}>
        <Lying />
      </g>
    </g>
  );
}
/** Two feet stand close, so each sandal looks a little outward. */
export const OUTWARD = 0.9;

export function Lying() {
  return (
    <>
      <path className="sole" d="M-2.9 0H2.9" />
      <path className="strap" d="M-2.9 -1Q-.6 -7.4 2.6 -1" />
    </>
  );
}
