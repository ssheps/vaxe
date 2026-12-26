import { useState, type CSSProperties, type ReactNode } from "react";
import {
  alight,
  casts,
  crowd,
  crowds,
  names,
  type Who,
} from "./golden-path.ts";
import {
  Arm,
  Coat,
  Fade,
  Legs,
  Nape,
  Person,
  Profile,
  Shadow,
  Swinging,
} from "./people";
import { Company, Layer, Stage } from "./stage";
import "./golden.css";

/**
 * Before sunset people dance by a speaker on the bench. The fewer minutes are
 * left, the more of them there are and the more of the dragon is alight; every
 * time one more comes up, watches and joins.
 */
export default function Golden({ left }: { left: number }) {
  // Nobody appears out of the air while the guest looks: the ring changes for
  // those who open the page or come back to it.
  const [last, set] = useState({ left, part: crowd(left) });
  if (last.left !== left)
    set({
      left,
      part: Math.abs(last.left - left) > 2 ? crowd(left) : last.part,
    });
  const { stay, comes } = crowds[last.part] ?? { stay: names, comes: "back" };
  return (
    <Stage
      key={last.part}
      name="golden"
      actors={casts[last.part] ?? []}
      lights={<Lights share={alight(left)} />}
    >
      <div className="passage">
        {names
          .filter((who) => who === comes || stay.includes(who))
          .map((who) => (
            <Dancer key={who} who={who} comes={who === comes} />
          ))}
        <Layer className="keeper">
          <Speaker />
          <Cat />
        </Layer>
      </div>
    </Stage>
  );
}

const looks: Record<
  Who,
  {
    coat: string;
    hair: string;
    skin?: string;
    /** To the viewer: the hands are in front of the body. */
    faces?: ReactNode;
    /** From behind: which way the head is turned. */
    turned?: 1 | -1;
    more?: ReactNode;
    pack?: boolean;
    fan?: boolean;
  }
> = {
  lead: {
    coat: "#1f9c98",
    hair: "#2b1f33",
    faces: (
      <>
        <circle className="hair" cx="-6.4" cy="-96" r="3.7" />
        <circle className="hair" cx="6.4" cy="-96" r="3.7" />
        <Happy />
      </>
    ),
  },
  copies: { coat: "#e8623a", hair: "#2b2230", turned: 1 },
  granny: {
    coat: "#f3e2c0",
    hair: "#d9d5dc",
    fan: true,
    faces: (
      <>
        <circle className="hair" cy="-97" r="3.8" />
        <Happy />
      </>
    ),
  },
  mate: { coat: "#5a50a8", hair: "#241a2b", turned: 1 },
  back: {
    coat: "#d6457a",
    hair: "#b8642f",
    skin: "#f0bd98",
    turned: -1,
    pack: true,
    more: <circle className="hair" cx="-3.4" cy="-10.4" r="3.8" />,
  },
};

function Happy() {
  return (
    <>
      <circle className="skin" cy="-87" r="7.8" />
      <path
        className="hair"
        d="M-8.4 -86Q-9 -96 0 -96.4Q9 -96 8.4 -86Q6 -91 2 -91.6Q-4 -92 -8.4 -86Z"
      />
      <path className="eyes" d="M-3 -86.4v.1M3 -86.4v.1" />
      <path className="smile" d="M-3 -83.4Q0 -80 3 -83.4" />
    </>
  );
}

/** Two bodies in one place: the first one dances, the other one walks. */
function Dancer({ who, comes }: { who: Who; comes: boolean }) {
  const { coat, hair, skin, faces, turned, more, pack, fan } = looks[who];
  const shade = `${who}-shade`;
  const cast = (
    <g className="casts">
      <Shadow fill={shade} />
    </g>
  );
  const head = turned && (
    <Profile looks={turned} cropped={!more}>
      <path className="eyes" d="M4.2 -1.4v.1" />
      {more}
    </Profile>
  );
  const body = (arms: ReactNode, top: ReactNode) => (
    <>
      {!faces && arms}
      <Coat />
      {pack && <Pack />}
      <g className="head">{top}</g>
      {faces && arms}
    </>
  );
  const own = {
    left: { x: -9.6, className: "left", shaded: !!faces },
    right: { x: 9.6, className: "right", shaded: !faces },
  };
  return (
    <Company className={who + (comes ? " guest" : "")}>
      <Fade id={shade} />
      <Person coat={coat} hair={hair} {...(skin && { skin })}>
        <g className="dances">
          <g className="follows">{cast}</g>
          <Leg side="a" x={-4.2} />
          <Leg side="b" x={4.2} />
          <g className="leans">
            {body(
              <>
                <Arm {...own.left}>{fan && <Fan />}</Arm>
                <Arm {...own.right} />
              </>,
              faces ?? head,
            )}
          </g>
        </g>
        {comes && (
          <g className="comes">
            {cast}
            <Legs />
            {body(
              <>
                <Swinging side={-1}>
                  <Arm {...own.left}>{fan && <Fan />}</Arm>
                </Swinging>
                <Swinging side={1}>
                  <Arm {...own.right} />
                </Swinging>
              </>,
              faces ?? (
                <>
                  <g className="ahead">
                    <Nape />
                    {more && <circle className="hair" cy="-97" r="3.8" />}
                  </g>
                  <g className="aside">{head}</g>
                </>
              ),
            )}
          </g>
        )}
      </Person>
    </Company>
  );
}

function Leg({ side, x }: { side: "a" | "b"; x: number }) {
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

/** A small one, on both shoulders. */
function Pack() {
  return (
    <>
      <path className="straps" d="M-6.6 -76V-66M6.6 -76V-66" />
      <path
        className="pack"
        d="M-7.4 -46Q-8.6 -56 -7.6 -66Q-6.4 -72.6 0 -72.6Q6.4 -72.6 7.6 -66Q8.6 -56 7.4 -46Q0 -44 -7.4 -46Z"
      />
      <path className="pocket" d="M-5.4 -55.4Q0 -57 5.4 -55.4" />
    </>
  );
}

/** Open, on one pin in the palm. */
function Fan() {
  return (
    <g transform="translate(0 16.5)">
      <g className="fan">
        {[-60, -30, 0, 30, 60].map((turn, i) => (
          <g key={turn} transform={`rotate(${turn})`}>
            <path
              className={i % 2 ? "silk" : "silk bright"}
              d="M-1.6 6L-5 18.2Q0 20.6 5 18.2L1.6 6Q0 6.8 -1.6 6Z"
            />
            <path className="rib" d="M0 0V18.6" />
          </g>
        ))}
      </g>
    </g>
  );
}

/** On the bench, with two notes: the page itself is silent. */
function Speaker() {
  return (
    <g transform="translate(737 320.8) scale(.5)">
      <ellipse className="cat-shadow" cx="8" rx="28" ry="2.6" />
      <path className="handle" d="M-13 -24Q-13 -32 0 -32Q13 -32 13 -24" />
      <rect className="box" x="-24" y="-25" width="48" height="25" rx="7" />
      <path className="gloss" d="M-18 -21.5H16" />
      <path className="rim" d="M-11.5 -11.8h.1M11.5 -11.8h.1" />
      <path className="cone" d="M-11.5 -11.8h.1M11.5 -11.8h.1" />
      <path className="cones" d="M-11.5 -11.8h.1M11.5 -11.8h.1" />
      <g className="note one">
        <path d="M0 0V-13Q5 -12 6 -7" />
        <ellipse cx="-2.6" rx="3.2" ry="2.4" />
      </g>
      <g className="note two">
        <path d="M0 0V-13H8V-1" />
        <ellipse cx="-2.6" rx="3.2" ry="2.4" />
        <ellipse cx="5.4" cy="-1" rx="3.2" ry="2.4" />
      </g>
    </g>
  );
}

/** From behind: the head goes after the dancers, the tail keeps the beat. */
function Cat() {
  return (
    <g transform="translate(770 320.6) scale(.44)">
      <g className="walkers pet">
        <ellipse className="cat-shadow" cx="8" rx="18" ry="2.6" />
        <path
          className="fur"
          d="M-13 0Q-16 -14 -9 -27Q-5 -34 0 -34Q5 -34 9 -27Q16 -14 13 0Q0 2.6 -13 0Z"
        />
        <path
          className="stripes"
          d="M-6 -24Q0 -21.4 6 -24M-7.6 -17Q0 -14 7.6 -17"
        />
        <g className="watches">
          <path
            className="fur"
            d="M-11.6 -39Q-13 -48 -10.6 -56L-4.4 -50H4.4L10.6 -56Q13 -48 11.6 -39Q9 -30 0 -30Q-9 -30 -11.6 -39Z"
          />
          <path className="stripes" d="M-4 -48.6V-43M0 -49.4V-42M4 -48.6V-43" />
        </g>
        <g className="hangs">
          <path className="tail" d="M0 0Q8 6 5 16T11 29" />
        </g>
      </g>
    </g>
  );
}

const BODY =
  "M438 214Q452 190 476 205Q488 216 502 204Q532 160 566 200Q576 213 588 201Q634 128 686 196Q696 210 706 198Q734 158 760 186Q772 199 786 182Q794 166 806 160";
/** The lamps of the promenade stand in front of the bridge: size and place. */
const LAMPS = [0.98, 0.56, 0.37].map((s) => ({
  s,
  place: `translate(${800 - 235 * s} ${203 + 151 * s}) scale(${s})`,
}));

/** The dragon of art/da-nang.mjs once more, with the lamps on. */
function Lights({ share }: { share: number }) {
  return (
    <div
      className="alight"
      style={{ "--share": share.toFixed(3) } as CSSProperties}
    >
      <Layer>
        <mask
          id="lamps"
          maskUnits="userSpaceOnUse"
          x="380"
          y="100"
          width="500"
          height="200"
        >
          <path fill="#fff" d="M380 100H880V300H380Z" />
          {LAMPS.map(({ s, place }) => (
            <g key={s} transform={place}>
              <path
                stroke="#000"
                strokeWidth="5.4"
                d="M0 0V-158Q0 -172 13 -172H18"
              />
              <path fill="#000" d="M7 -171H27L24 -161H10Z" />
            </g>
          ))}
        </mask>
        <g mask="url(#lamps)">
          <path
            className="water"
            d="M452 222h15M478 229h19M506 222h12M520 236h20M548 226h14M566 243h17M590 221h13M604 234h18M632 225h12M646 238h14M664 219h11M684 228h12M706 217h9"
          />
          <path className="halo" d={BODY} />
          <path className="belly" d={BODY} />
          <path className="gold" d={BODY} transform="translate(-.4 -1)" />
          <path className="bulbs" d={BODY} transform="translate(-.6 -2.2)" />
          <path
            className="gold tip"
            d="M440 213Q428 206 424 194Q433 198 437 203Q434 192 439 184Q444 194 443 204Q449 198 456 198Q450 208 440 213Z"
          />
          <g transform="translate(806 160)">
            <path
              className="gold tip"
              d="M-10 4Q-12 -8 -2 -14Q6 -19 14 -15L31 -12Q35 -9 30 -7L18 -5Q22 -2 29 -3Q32 0 26 3Q14 8 4 8Q-6 10 -10 4Z"
            />
            <path
              className="horns"
              d="M-4 -12Q-12 -20 -22 -21Q-14 -15 -12 -8ZM2 -15Q-2 -25 -12 -30Q-7 -21 -5 -12Z"
            />
            <circle cx="9" cy="-10" r="2" fill="#33244a" />
          </g>
        </g>
      </Layer>
    </div>
  );
}
