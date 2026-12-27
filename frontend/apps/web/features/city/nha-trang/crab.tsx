import type { ReactNode } from "react";

/** Lives on the beach at every part of the day. It goes sideways, as crabs do. */
export function Crab({ children }: { children?: ReactNode }) {
  return (
    <g className="crab">
      <g transform="translate(0 -1) scale(1.15)">
        {children}
        <g className="steps">
          <path
            className="limbs"
            d="M-4 -3L-8.4 -4.4L-9.4 .6M-3 -2L-6 -1.6L-6.6 1M4 -3L8.4 -4.4L9.4 .6M3 -2L6 -1.6L6.6 1"
          />
        </g>
        <g transform="translate(-5 -5.4)">
          <g className="claw a">
            <path className="limbs" d="M0 0L-3.4 -3" />
            <path
              className="shell"
              d="M-3 -2.4Q-7.4 -4 -5.6 -8.6L-4 -6L-2 -8.4Q0 -4.6 -3 -2.4Z"
            />
          </g>
        </g>
        <g transform="translate(5 -5.4)">
          <g className="claw b">
            <path className="limbs" d="M0 0L3.4 -3" />
            <path
              className="shell"
              d="M3 -2.4Q7.4 -4 5.6 -8.6L4 -6L2 -8.4Q0 -4.6 3 -2.4Z"
            />
          </g>
        </g>
        <path
          className="shell"
          d="M-7 -4.6Q-6 -9 0 -9Q6 -9 7 -4.6Q5 -.4 0 -.4Q-5 -.4 -7 -4.6Z"
        />
        <path className="limbs" d="M-2 -8.6V-11M2 -8.6V-11" />
        <path className="look" d="M-2 -11.4v.1M2 -11.4v.1" />
      </g>
    </g>
  );
}
