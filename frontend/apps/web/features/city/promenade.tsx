import type { CSSProperties, ReactNode } from "react";
import type { Daylight, Phase } from "./sun-model";
import "./promenade.css";

const street = 820;
const tiles = 3;

/**
 * A slow walk by the sea, a different one for each part of the day.
 * Only the light is real. There are no clouds or rain: that would be a forecast.
 * The coast looks east, so the sun rises from the water and sets behind the viewer.
 */
export function Promenade({ light }: { light: Daylight }) {
  const { phase, progress } = light;
  const dark = phase === "night" || phase === "predawn" || phase === "evening";
  const morning = !dark && progress < 0.5;
  const at = morning
    ? { x: 590 + progress * 260, y: 200 - Math.sin(Math.PI * progress) * 138 }
    : { x: phase === "night" ? 610 : 770, y: 78 };
  // On a phone the clock takes the left of the sky.
  const aside = at.x < 730 ? "aside" : undefined;
  return (
    <div className="panorama promenade" aria-hidden="true">
      {dark && (
        <>
          <Layer className="twinkle">
            <path d="M470 60h.1M590 34h.1M842 40h.1M700 118h.1M540 140h.1" />
          </Layer>
          <Layer className="twinkle later">
            <path d="M520 96h.1M660 52h.1M810 130h.1M430 118h.1M742 24h.1" />
          </Layer>
        </>
      )}
      <Layer>
        {phase === "predawn" && (
          <>
            <radialGradient id="dawn-light">
              <stop offset="0" stopColor="#ffcf9c" stopOpacity=".85" />
              <stop offset="1" stopColor="#ffcf9c" stopOpacity="0" />
            </radialGradient>
            <ellipse className="dawn" cx="640" cy="205" rx="260" ry="110" />
          </>
        )}
        {morning && (
          <g className={aside} transform={`translate(${at.x} ${at.y})`}>
            <circle className="halo" r="58" />
            <circle className="disc" r="34" />
          </g>
        )}
        {dark && phase !== "predawn" && (
          <g className={aside} transform={`translate(${at.x} ${at.y})`}>
            <circle className="halo" r="62" />
            <circle className="disc" r="36" />
            <g className="craters">
              <circle cx="-12" cy="-12" r="6" />
              <circle cx="9" cy="6" r="8" />
              <circle cx="14" cy="-15" r="4" />
            </g>
          </g>
        )}
      </Layer>
      {!dark && (
        <svg className="birds" viewBox="0 0 90 40">
          <path d="M4 14q8 -9 14 0q6 -9 14 0" />
          <path d="M44 28q6 -7 11 0q5 -7 11 0" />
        </svg>
      )}
      <div className="sea" />
      <Layer className="waves" width={street * tiles}>
        <Waves y={222} />
      </Layer>
      <Layer className="waves near" width={street * tiles}>
        <Waves y={254} />
      </Layer>
      {(morning || (dark && phase !== "predawn")) && (
        <>
          <Layer className="glitter">
            <path
              className={aside}
              transform={`translate(${at.x} 0)`}
              d="M-26 214h52M-12 234h38M-34 254h30M8 270h28"
            />
          </Layer>
          <Layer className="glitter later">
            <path
              className={aside}
              transform={`translate(${at.x} 0)`}
              d="M-16 224h30M-32 244h34M6 260h32M-24 274h24"
            />
          </Layer>
        </>
      )}
      <div className="boat">
        <svg viewBox="0 0 70 60">
          <path className="mast" d="M34 8V42" />
          <path className="sail" d="M37 8Q62 24 60 38H37Z" />
          <path className="hull" d="M8 42H62Q58 55 46 55H22Q12 54 8 42Z" />
          <circle className="lantern" cx="34" cy="9" r="4" />
        </svg>
      </div>
      <Layer className="street" width={street * tiles}>
        <defs>
          <radialGradient id="lamp-light">
            <stop offset="0" stopColor="#ffd98a" stopOpacity=".75" />
            <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
          </radialGradient>
          <g id="street-tile" className="tile">
            <Street />
          </g>
        </defs>
        {Array.from({ length: tiles }, (_, i) => (
          <use key={i} href="#street-tile" x={i * street} />
        ))}
      </Layer>
      <svg className="walkers" viewBox="-110 -170 220 190">
        <ellipse className="shade" cx="0" cy="3" rx="44" ry="6" />
        {/* Drawn walking right, shown walking towards the text. */}
        <g transform="scale(-1 1)">{walks[phase]}</g>
      </svg>
    </div>
  );
}

function Layer({
  className = "",
  width = 880,
  children,
}: {
  className?: string;
  width?: number;
  children: ReactNode;
}) {
  return (
    <svg
      className={"layer " + className}
      viewBox={`0 0 ${width} 384`}
      style={{ aspectRatio: width + "/384" }}
    >
      {children}
    </svg>
  );
}

function Waves({ y }: { y: number }) {
  return Array.from({ length: 21 }, (_, i) => (
    <path
      key={i}
      d={`M${i * 120 + ((i * 37) % 3) * 9} ${y + (i % 3) * 9}q9 -5 18 0t18 0`}
    />
  ));
}

function Street() {
  return (
    <>
      <path className="path" d="M0 300H821V384H0Z" />
      <path className="stone" d="M0 283H821V302H0Z" />
      <path className="cap" d="M0 278H821V285H0Z" />
      <path
        className="joints"
        d="M60 286v14M170 286v14M280 286v14M390 286v14M500 286v14M610 286v14M720 286v14M90 326h70M330 366h90M560 330h50M700 360h80"
      />
      <g transform="translate(150 306)">
        <path className="trunk" d="M-6 0Q0 -50 -4 -112L8 -112Q8 -50 10 0Z" />
        <path
          className="leaf"
          d="M-62 -118C-84 -150 -50 -186 -22 -180C-8 -214 48 -210 54 -174C86 -168 88 -120 54 -112C30 -96 -40 -94 -62 -118Z"
        />
        <path
          className="leaf light"
          d="M-40 -140C-44 -164 -22 -172 -8 -164C8 -182 36 -170 32 -152C12 -142 -20 -130 -40 -140Z"
        />
      </g>
      <g transform="translate(300 306)">
        <path className="pot" d="M-24 -24H24L18 0H-18Z" />
        <path
          className="leaf"
          d="M-24 -24Q-30 -44 -12 -44Q-6 -58 6 -48Q26 -52 24 -24Z"
        />
        <path className="petals" d="M-12 -38h.1M4 -44h.1M14 -32h.1" />
      </g>
      <g transform="translate(440 306)">
        <circle className="lamp-glow" cx="26" cy="-164" r="66" />
        <ellipse className="lamp-pool" cx="26" cy="36" rx="96" ry="26" />
        <path className="iron" d="M0 0V-150Q0 -172 24 -172" />
        <path className="iron wide" d="M-7 0H7" />
        <path className="bulb" d="M14 -170H38L34 -160H18Z" />
      </g>
      <g transform="translate(600 308)">
        <path className="iron" d="M-34 0V-20M34 0V-20" />
        <path className="wood" d="M-44 -22H44M-42 -36H42M-42 -46H42" />
      </g>
      <g transform="translate(740 306)">
        <path className="trunk" d="M-4 0Q0 -40 -2 -86L6 -86Q6 -40 8 0Z" />
        <path
          className="leaf"
          d="M-40 -84C-58 -112 -30 -138 -8 -132C10 -156 46 -140 44 -114C58 -92 34 -78 12 -80C-6 -72 -30 -72 -40 -84Z"
        />
      </g>
    </>
  );
}

/** Each part of the day has its own passer-by. */
const walks: Record<Phase, ReactNode> = {
  night: (
    <g transform="scale(1.15)">
      <Pet cat />
    </g>
  ),
  predawn: (
    <Person cloth="#84c5ae">
      <path className="mat" d="M-15 -90L-9 -58" />
    </Person>
  ),
  sunrise: (
    <>
      <g transform="translate(46 0)">
        <Pet />
      </g>
      <g transform="translate(-24 0)">
        <Person
          cloth="#ed632f"
          holds={<path className="string" d="M26 -61Q50 -26 88 -31" />}
        />
      </g>
    </>
  ),
  day: (
    <Person
      cloth="#fff9e5"
      holds={
        <>
          <path className="string pole" d="M27 -56L13 -142" />
          <path
            className="umbrella"
            transform="translate(12 -136) rotate(-9)"
            d="M-42 6Q-34 -30 0 -30T42 6Q28 -2 14 5Q0 -2 -14 5Q-28 -2 -42 6Z"
          />
        </>
      }
    />
  ),
  late: <Rider />,
  golden: (
    <>
      <g transform="translate(-22 0)">
        <Person cloth="#217b78" />
      </g>
      <g transform="translate(32 0) scale(.64)">
        <Person
          cloth="#fff9e5"
          late
          holds={
            <g className="balloon">
              <path className="string" d="M26 -61Q18 -104 30 -146" />
              <ellipse cx="31" cy="-168" rx="19" ry="23" />
            </g>
          }
        />
      </g>
    </>
  ),
  evening: (
    <>
      <g transform="translate(20 -3) scale(.96)">
        <Person cloth="#f9cfa9" hair="long" late />
      </g>
      <g transform="translate(-16 0)">
        <Person cloth="#ed632f" />
      </g>
    </>
  ),
};

function Person({
  cloth,
  hair,
  late,
  holds,
  children,
}: {
  cloth: string;
  hair?: "long";
  late?: boolean;
  /** Something in the near hand. That arm stays still. */
  holds?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <g
      className={"person" + (late ? " late" : "")}
      style={{ "--cloth": cloth } as CSSProperties}
    >
      <g className="far">
        <Arm className="arm b" />
        <Leg side="b" />
      </g>
      <Leg side="a" />
      {children}
      <path
        className="cloth"
        d="M-9 -48L-9 -82Q-8 -95 1 -95Q11 -95 11 -82L10 -48Z"
      />
      <path className="skin" d="M-2 -100h7v8h-7z" />
      <circle className="skin" cx="3" cy="-107" r="10" />
      <path className="skin" d="M12 -109l4 4l-4 2z" />
      <path
        className="hair"
        d={
          hair
            ? "M11 -114Q4 -122 -5 -118Q-13 -112 -10 -98Q-10 -90 -13 -84Q-2 -84 -2 -96L-1 -108Q6 -108 11 -114Z"
            : "M12 -113Q6 -122 -4 -118Q-11 -112 -7 -101L-2 -102L-1 -108Q6 -108 12 -113Z"
        }
      />
      {holds ? (
        <>
          <g transform="translate(1 -86) rotate(-38)">
            <ArmShape />
          </g>
          {holds}
        </>
      ) : (
        <Arm className="arm a" />
      )}
    </g>
  );
}

function ArmShape() {
  return (
    <>
      <path className="limb sleeve" d="M0 0V17" />
      <path className="limb hand" d="M0 18L5 35" />
    </>
  );
}
function Arm({ className }: { className: string }) {
  return (
    <g transform="translate(1 -86)">
      <g className={className}>
        <ArmShape />
      </g>
    </g>
  );
}
function Leg({ side }: { side: "a" | "b" }) {
  return (
    <g transform="translate(0 -52)">
      <g className={"thigh " + side}>
        <path className="limb trousers" d="M0 0V26" />
        <g transform="translate(0 26)">
          <g className={"shin " + side}>
            <path className="limb trousers thin" d="M0 0V21" />
            <path className="limb shoe" d="M-1 24H8" />
          </g>
        </g>
      </g>
    </g>
  );
}

export function Pet({ cat = false }: { cat?: boolean }) {
  const paw = (x: number, side: string) => (
    <g transform={`translate(${x} -18)`}>
      <path className={"paw " + side} d="M0 0V16" />
    </g>
  );
  return (
    <g className={cat ? "pet cat" : "pet"}>
      <g className="far">
        {paw(-13, "b")}
        {paw(13, "a")}
      </g>
      <g transform="translate(-18 -25)">
        <path
          className="tail"
          d={cat ? "M0 0Q-16 -4 -14 -20T-6 -34" : "M0 0Q-9 -5 -10 -16"}
        />
      </g>
      <path
        className="fur"
        d="M-20 -22Q-20 -31 -10 -31H12Q21 -31 21 -22Q21 -14 12 -14H-10Q-20 -14 -20 -22Z"
      />
      <circle className="fur" cx="24" cy="-34" r="9" />
      {cat ? (
        <path className="fur" d="M16 -38L17 -50L24 -42L31 -50L32 -37Z" />
      ) : (
        <>
          <path className="fur" d="M26 -36L40 -32Q40 -27 34 -27H24Z" />
          <path className="ear" d="M18 -42Q12 -38 15 -28Q22 -30 22 -40Z" />
        </>
      )}
      {paw(-15, "a")}
      {paw(15, "b")}
    </g>
  );
}

function Rider() {
  const wheel = (x: number) => (
    <g transform={`translate(${x} -22)`}>
      <circle className="tyre" r="21" />
      <path
        className="spokes"
        d="M-20 0H20M0 -20V20M-14 -14L14 14M-14 14L14 -14"
      />
    </g>
  );
  return (
    <g className="rider" style={{ "--cloth": "#84c5ae" } as CSSProperties}>
      <path className="limb trousers far" d="M-14 -62L6 -46L-4 -24" />
      {wheel(-34)}
      {wheel(36)}
      <path
        className="frame"
        d="M-34 -22L-16 -52H22L0 -22H-34M0 -22L-18 -58M36 -22L20 -62L28 -66"
      />
      <path className="limb saddle" d="M-26 -60H-12" />
      <path className="limb trousers" d="M-16 -63L10 -50L4 -20" />
      <path className="limb shoe" d="M2 -17H12" />
      <path
        className="cloth"
        d="M-26 -62Q-24 -88 -8 -102Q2 -106 6 -98Q6 -84 -8 -60Z"
      />
      <path className="limb sleeve" d="M0 -95L10 -80" />
      <path className="limb hand" d="M10 -80L26 -67" />
      <circle className="skin" cx="7" cy="-114" r="10" />
      <path className="skin" d="M16 -116l4 4l-4 2z" />
      <path className="umbrella" d="M-6 -114Q-4 -128 8 -128T20 -116Z" />
    </g>
  );
}
