import { actors, gulls } from "./day-path.ts";
import {
  Arm,
  Coat,
  Cup,
  Face,
  Fade,
  Legs,
  Nape,
  Person,
  Profile,
  Shadow,
  SleepingCat,
} from "../scene/people";
import { Company, Layer, Stage } from "./stage";
import "./day.css";

/**
 * Two drink iced coffee on a bench under the palm. A third comes along the
 * promenade and waves, they move up, he sits down. Later he goes on. A cat sleeps
 * under the bench all the time.
 */
export default function Day() {
  return (
    <Stage name="day" actors={actors}>
      <Layer className="flock">
        {gulls.map((i) => (
          <g key={i} className={`gull g${i}`}>
            <path className="wing" d="M.6 .8Q-5 -5.4 -14 -4.6Q-7 -2 0 2.6Z" />
            <path className="wing b" d="M-.6 .8Q5 -5.4 14 -4.6Q7 -2 0 2.6Z" />
          </g>
        ))}
      </Layer>
      <div className="passage">
        <Company className="guest">
          <Fade id="day-shade" />
          <g className="casts">
            <Shadow fill="day-shade" />
          </g>
          <Person coat="#2c6f9c" hair="#b65a2b" skin="#f0b68c">
            <Legs />
            <g className="sinks">
              <g className="bows">
                <g className="comes">
                  <path className="pack" d="M-9 -78h18v6h-18z" />
                  <Coat />
                  <path className="straps" d="M-6.4 -76V-52M6.4 -76V-52" />
                  <g className="meets">
                    <Face />
                  </g>
                  <Arm x={-9.6} className="hail" />
                  <Arm x={9.6} className="holds" shaded>
                    <g className="cup">
                      <Cup />
                    </g>
                  </Arm>
                </g>
                <g className="turns">
                  <SideCoat />
                  <Arm x={1} className="brings">
                    <g className="cup">
                      <Cup />
                    </g>
                  </Arm>
                </g>
                <g className="goes">
                  <Arm x={-9.6} className="sips left third">
                    <g className="cup">
                      <Cup />
                    </g>
                  </Arm>
                  <Arm x={9.6} className="rest right" shaded />
                  <Coat />
                  <path
                    className="pack"
                    d="M-7.6 -72Q-7.6 -77 0 -77Q7.6 -77 7.6 -72L8 -49Q0 -46 -8 -49Z"
                  />
                  <path className="pocket" d="M-5 -59.5H5" />
                </g>
                {/* The head turns by itself, before the shoulders. */}
                <Nape className="ahead" />
                <Profile looks={-1} className="aside" />
              </g>
            </g>
          </Person>
        </Company>
      </div>
      <Layer className="people sitting">
        <Seat x={757.6} className="first">
          <Person coat="#e8632f" hair="#2a2330">
            <Legs />
            <g className="sinks">
              <g className="laugh">
                <Arm x={-9.6} className="rest left" />
                <Arm x={9.6} className="sips right" shaded>
                  <g className="cup">
                    <Cup />
                  </g>
                </Arm>
                <Coat />
                <Nape className="ahead" />
                <Profile looks={1} className="aside" />
              </g>
            </g>
          </Person>
        </Seat>
        <Seat x={790} className="second">
          <Person coat="#f4bd3d" hair="#3b2a2c">
            <Legs />
            <g className="sinks">
              <g className="laugh">
                <Arm x={-9.6} className="sips left">
                  <g className="cup">
                    <Cup />
                  </g>
                </Arm>
                <Arm x={9.6} className="tells" shaded />
                <Coat />
                <Nape className="ahead" />
                <Profile looks={-1} className="to-first" />
                <Profile looks={1} className="to-guest" />
              </g>
            </g>
          </Person>
        </Seat>
      </Layer>
      <Layer>
        <path
          className="bench-legs"
          d="M726 328h13v17h-13zM812.4 328h13v17h-13z"
        />
        <path className="bench-front" d="M721 322.6h109.2v7.6H721z" />
        <g transform="translate(784 345) scale(.52)">
          <SleepingCat />
        </g>
      </Layer>
    </Stage>
  );
}

/** The third friend from his left side, on the way from the face to the back. */
function SideCoat() {
  return (
    <>
      <path
        className="pack slung"
        d="M4 -75Q13.6 -76 14.2 -67L14 -51Q13.6 -47.4 4 -48Z"
      />
      <path
        className="coat"
        d="M-6.6 -39L-7.8 -65Q-7.4 -77 .4 -77Q7.8 -76.6 7.8 -67L6.8 -39Q0 -36 -6.6 -39Z"
      />
      <path
        className="lit"
        d="M-6.6 -39L-7.8 -65Q-7.4 -76 -2 -77Q-5.4 -68 -4 -38Z"
      />
      <path className="skin" d="M-2.6 -82h5.2v7h-5.2z" />
      <path className="straps" d="M1 -76.4Q-5.4 -70 -3.4 -61Q-1 -54.6 7 -53" />
    </>
  );
}

function Seat({
  x,
  className,
  children,
}: {
  x: number;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <g transform={`translate(${x} 342.7) scale(.937)`}>
      <g className={className}>{children}</g>
    </g>
  );
}
