import type { CSSProperties, ReactNode } from "react";

type Look = { coat: string; hair: string; skin?: string };

/** One cut-paper person, 96 tall, the feet at 0, 0. */
export function Person({
  x = 0,
  coat,
  hair,
  skin,
  children,
}: Look & { x?: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse className="touch" rx="11" ry="2" />
      <g
        className="friend"
        style={
          {
            "--coat": coat,
            "--hair": hair,
            ...(skin && { "--skin": skin }),
          } as CSSProperties
        }
      >
        {children}
      </g>
    </g>
  );
}

export function Legs() {
  return (
    <g className="stance">
      <Leg x={-4.2} side="a" />
      <Leg x={4.2} side="b" />
    </g>
  );
}

function Leg({ x, side }: { x: number; side: "a" | "b" }) {
  return (
    <g transform={`translate(${x} -41)`}>
      <g className={"leg " + side}>
        <path className="legs" d="M0 0V36" />
        <path className="shoes" d="M0 38.4h.1" />
      </g>
    </g>
  );
}

/** A leg with a knee: the thigh hangs from the hip, the shin from the knee. */
export function BentLeg({ side, x }: { side: "a" | "b"; x: number }) {
  return (
    <g transform={`translate(${x} -41)`}>
      <g className={`thigh ${side}`}>
        <path className="legs" d="M0 0V18" />
        <g transform="translate(0 18)">
          <g className="shin">
            <path className="legs" d="M0 0V18" />
            <path className="shoes" d="M0 20.4h.1" />
          </g>
        </g>
      </g>
    </g>
  );
}

export function Coat() {
  return (
    <>
      <path
        className="coat"
        d="M-10 -39L-11.5 -68Q-11 -77 0 -77Q11 -77 11.5 -68L10 -39Q0 -36 -10 -39Z"
      />
      <path
        className="lit"
        d="M-10 -39L-11.5 -68Q-11 -76 -4 -77Q-8 -70 -7 -38Z"
      />
      <path className="skin" d="M-2.6 -82h5.2v7h-5.2z" />
    </>
  );
}

/** An arm hangs from the shoulder at x and bends in the elbow. */
export function Arm({
  x,
  className,
  shaded = false,
  children,
}: {
  x: number;
  className: string;
  shaded?: boolean;
  children?: ReactNode;
}) {
  const sleeve = "sleeve" + (shaded ? " shaded" : "");
  return (
    <g transform={`translate(${x} -71)`}>
      <g className={className}>
        <path className={sleeve} d="M0 0V12" />
        <g transform="translate(0 12)">
          <g className="hand">
            <path className={sleeve} d="M0 0V12" />
            <circle className="palm" cy="16.5" r="2.9" />
            {children}
          </g>
        </g>
      </g>
    </g>
  );
}

/** The arm swings with the steps, inside the swing it does its own work. */
export function Swinging({
  side,
  children,
}: {
  side: 1 | -1;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${9.6 * side} -71)`}>
      <g className={side < 0 ? "arm a" : "arm b"}>
        <g transform={`translate(${-9.6 * side} 71)`}>{children}</g>
      </g>
    </g>
  );
}

/** From behind, the head turned to the left (-1) or to the right (1). */
export function Profile({
  looks,
  className,
  cropped = false,
  children,
}: {
  looks: 1 | -1;
  className?: string;
  /** Short hair: the neck is seen. */
  cropped?: boolean;
  /** What is seen when the body does not have its back to the viewer. */
  children?: ReactNode;
}) {
  return (
    <g className={className}>
      <g transform={`translate(0 -87) scale(${looks} 1)`}>
        <circle className="skin" r="7.6" />
        <path className="skin" d="M6.6 -1.6L10 1.2L6.8 2.4Z" />
        <path className="smile" d="M3.6 3.6Q5.4 5 7 3.4" />
        <path
          className="hair"
          d={
            cropped
              ? "M6 -6.4Q2 -11 -4 -8.8Q-10 -5 -8.6 2Q-7.8 5.4 -4.6 5Q-1.4 4.4 .2 1L1 -3Q4.6 -3 6 -6.4Z"
              : "M6 -6.4Q2 -11 -4 -8.8Q-10 -5 -8.6 2Q-8.6 9 -4 11Q-.6 8 .2 2L1 -3Q4.6 -3 6 -6.4Z"
          }
        />
        {children}
      </g>
    </g>
  );
}

export function Nape({ className }: { className?: string }) {
  return (
    <g className={className}>
      <path
        className="hair"
        d="M0 -96Q8.6 -96 8.4 -87Q8.4 -80 3 -79H-3Q-8.4 -80 -8.4 -87Q-8.6 -96 0 -96Z"
      />
    </g>
  );
}

/** The face of someone who comes towards the viewer. */
export function Face() {
  return (
    <>
      <circle className="skin" cy="-87" r="7.8" />
      <path
        className="hair"
        d="M-8.4 -86Q-9 -96 0 -96.4Q9 -96 8.4 -86Q6 -91 2 -91.6Q-4 -92 -8.4 -86Z"
      />
      <path className="eyes" d="M-3 -86.4v.1M3 -86.4v.1" />
      <path className="smile" d="M-2.8 -83Q0 -80.8 2.8 -83" />
    </>
  );
}

/** Nón lá, a hat of palm leaves with a ribbon under the chin. */
export function LeafHat() {
  return (
    <>
      <path className="ribbon" d="M-8 -90Q-7 -80 0 -78.6Q7 -80 8 -90" />
      <path
        className="hat"
        d="M-18 -90Q0 -85 18 -90L1.8 -107.4Q0 -109 -1.8 -107.4Z"
      />
      <path
        className="hat-shade"
        d="M4 -87.6Q12 -88 18 -90L1.8 -107.4Q3.6 -96 4 -87.6Z"
      />
    </>
  );
}

/** A lamp or the sun throws the figure on the ground. */
export function Shadow({ x = 0, fill }: { x?: number; fill: string }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path
        className="cast"
        fill={`url(#${fill})`}
        d="M-8 1L-7.5 -40L-11 -68Q-10 -77 -3 -78Q-8.5 -81 -8.4 -88Q-7 -96 0 -96Q7 -96 8.4 -88Q8.5 -81 3 -78Q10 -77 11 -68L7.5 -40L8 1H1L0 -36L-1 1Z"
      />
    </g>
  );
}

/** A shadow is darker at the feet. */
export function Fade({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x2="0" y2="-96">
        <stop className="shade" />
        <stop className="shade" offset="1" stopOpacity=".12" />
      </linearGradient>
    </defs>
  );
}

/** Iced coffee to go. */
export function Cup() {
  return (
    <>
      <path className="glass" d="M-3.4 -5.5H3.4L2.6 4.5H-2.6Z" />
      <path className="coffee" d="M-3.1 -2.4H3.1L2.6 4.5H-2.6Z" />
      <path className="straw" d="M.6 -5L2.6 -11.5" />
    </>
  );
}

/** Curled up, the nose to the left. */
export function SleepingCat({ children }: { children?: ReactNode }) {
  return (
    <g className="walkers pet asleep">
      <path
        className="fur"
        d="M-20 0Q-26 -9 -14 -15Q2 -22 16 -15Q26 -9 21 0Z"
      />
      <g className="nods">
        <path
          className="fur"
          d="M-26 -9Q-27 -15 -24 -21L-18 -17H-13L-7 -20Q-5 -14 -7 -8Q-10 0 -17 0Q-24 -1 -26 -9Z"
        />
        <path className="lids" d="M-23 -7.5q2 1.8 4 0M-15 -7.5q2 1.8 4 0" />
        {children}
      </g>
      <path className="tail" d="M21 -5Q16 1 2 -1.6" />
    </g>
  );
}

/** Sits on its hind legs and looks to the left. */
export function SittingCat() {
  return (
    <g className="walkers pet">
      <g transform="translate(13 -4)">
        <path className="tail" d="M0 0Q14 1 13 -11T8 -22" />
      </g>
      <path
        className="fur"
        d="M-11 0Q-13 -18 -8 -27Q-4 -33 3 -31Q16 -22 17 -7Q17 0 12 0Z"
      />
      <path
        className="fur"
        d="M-17 -39Q-18 -46 -15 -54L-8 -48H-3L4 -54Q7 -46 5 -38Q3 -30 -6 -30Q-15 -31 -17 -39Z"
      />
    </g>
  );
}

/** Two lamps throw shadows at a time; they turn and grow as people pass them. */
export function Shadows({ of, id }: { of: number[]; id: string }) {
  return (
    <>
      <Fade id={id} />
      {["a", "b"].map((lamp) => (
        <g key={lamp} className={"casts " + lamp}>
          {of.map((x) => (
            <Shadow key={x} x={x} fill={id} />
          ))}
        </g>
      ))}
    </>
  );
}
