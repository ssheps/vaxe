import type { ReactNode } from "react";
import "./cat.css";

/** The leg of two bones: h is hind, f is fore; n is near, f is far. */
function Paw({ x, name }: { x: number; name: "hf" | "ff" | "hn" | "fn" }) {
  return (
    <g transform={`translate(${x} -17.5)`}>
      <g className={"haunch " + name}>
        <path d="M0 0V9.3" />
        <g transform="translate(0 9.3)">
          <path className={"shank " + name} d="M0 0V9.3" />
        </g>
      </g>
    </g>
  );
}

/** A cat on four paws, 50 tall, looks to the right. art/cat.mjs moves it. */
export function Cat({ children }: { children?: ReactNode }) {
  return (
    <g className="cat-body">
      <g className="behind">
        <Paw x={-11} name="hf" />
        <Paw x={12} name="ff" />
      </g>
      <g transform="translate(-18 -26)">
        <g className="tail-base">
          <path className="tail" d="M0 0Q-16 -4 -14 -20T-6 -34" />
        </g>
      </g>
      <path
        className="fur"
        d="M-21 -22Q-21 -31 -11 -31.5Q2 -29.5 12 -32L18 -38L27 -27Q22 -15 13 -13.5Q0 -16 -9 -14Q-21 -12 -21 -22Z"
      />
      <Paw x={-14} name="hn" />
      <Paw x={14.5} name="fn" />
      <g className="cat-head">
        <circle className="fur" cx="24" cy="-34" r="9" />
        <path className="fur" d="M16 -38L17 -50L24 -42L31 -50L32 -37Z" />
        {children}
      </g>
    </g>
  );
}
