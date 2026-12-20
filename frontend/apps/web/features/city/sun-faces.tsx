const turns = Array.from({ length: 8 }, (_, i) => i * 45);

export function SunFace() {
  return (
    <svg viewBox="-60 -60 120 120" aria-hidden="true">
      <g className="sun-rays">
        {turns.map((turn) => (
          <path
            key={turn}
            d="M0 -41V-52"
            transform={"rotate(" + turn + ")"}
            stroke="#ed632f"
            strokeWidth="9"
            strokeLinecap="round"
          />
        ))}
      </g>
      <circle r="33" fill="#ffbd57" />
      <path d="M-8 32A33 33 0 0 0 32 -8 36 36 0 0 1 -8 32Z" fill="#f5a03a" />
      <g fill="none" stroke="#164b4d" strokeWidth="3.6" strokeLinecap="round">
        <g className="calm">
          <path d="M-12 -5v1M12 -5v1" strokeWidth="5.5" />
          <path d="M-5 11H5" />
        </g>
        <g className="happy">
          <path d="M-17 -3q5 -7 10 0M7 -3q5 -7 10 0" />
          <path d="M-14 7Q0 25 14 7Z" fill="#fff9e5" strokeLinejoin="round" />
        </g>
      </g>
      <g className="happy" fill="#ed632f" opacity=".55">
        <circle cx="-21" cy="6" r="4" />
        <circle cx="21" cy="6" r="4" />
      </g>
    </svg>
  );
}

export function MoonFace() {
  return (
    <svg viewBox="-48 -48 96 96" aria-hidden="true">
      <circle r="40" fill="#fff9e5" />
      <path
        d="M14 -37.5A40 40 0 1 0 14 37.5 46 46 0 0 1 14 -37.5Z"
        fill="#84c5ae"
        opacity=".55"
      />
      <g fill="#e0ba78" opacity=".75">
        <circle cx="17" cy="-14" r="7" />
        <circle cx="4" cy="14" r="9" />
        <circle cx="25" cy="13" r="4" />
        <circle cx="-5" cy="-19" r="4" />
      </g>
      <circle r="38.5" fill="none" stroke="#164b4d" strokeWidth="3" />
    </svg>
  );
}

/** The other side of the same moon: one line for brows and nose, the eyes and smile of the sun. */
export function MoonSmile() {
  return (
    <svg viewBox="-48 -48 96 96" aria-hidden="true">
      <circle r="40" fill="#fff9e5" />
      <path
        d="M-12 38A40 40 0 0 0 38 -12 44 44 0 0 1 -12 38Z"
        fill="#84c5ae"
        opacity=".55"
      />
      <g fill="#e0ba78" opacity=".6">
        <circle cx="4" cy="-29" r="4.5" />
        <circle cx="-9" cy="-32" r="2.5" />
      </g>
      <g
        fill="none"
        stroke="#164b4d"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M-25 -13Q-15 -21 -5 -13Q-2 -7 -4 3Q-4 7 2 7M5 -13Q15 -21 25 -13" />
        <path d="M-22 -4Q-15 -10 -8 -4M8 -4Q15 -10 22 -4" />
        <path d="M-16 14Q0 34 16 14Z" fill="#fff9e5" />
      </g>
      <g fill="#ed632f" opacity=".5">
        <circle cx="-24" cy="7" r="4.5" />
        <circle cx="24" cy="7" r="4.5" />
      </g>
      <circle r="38.5" fill="none" stroke="#164b4d" strokeWidth="3" />
    </svg>
  );
}
