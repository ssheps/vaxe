import { LocateFixed, MapPin } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { offer, type Option } from "./locations";
import { CityPicker } from "./city-picker";
import "./far-away.css";

/** There is no vaxe where the guest is: we are on the way, and other cities are open. */
export function FarAway({
  options,
  nearest,
  busy,
  failed,
  choose,
  locate,
}: {
  options: Option[];
  /** The ids of the cities close to the guest. */
  nearest: number[];
  busy: boolean;
  /** The last request got no answer. */
  failed: string;
  choose: (id: number) => void;
  locate: () => void;
}) {
  const { t } = useLanguage();
  const { cities, more } = offer(options, nearest);
  return (
    <section className="welcome geo-plan far" aria-labelledby="far-title">
      <Road />
      <div className="intro">
        <h1 id="far-title">{t.far.title}</h1>
        <p>{t.far.promise}</p>
        {options.length > 0 && (
          <div className="far-cities">
            <h2>{more && cities.length > 0 ? t.far.near : t.far.open}</h2>
            {cities.length > 0 && (
              <div className="geo-actions">
                {cities.map((city) => (
                  <button
                    key={city.id}
                    className="primary"
                    disabled={busy}
                    onClick={() => choose(city.id)}
                  >
                    <MapPin />
                    {city.name}
                  </button>
                ))}
              </div>
            )}
            {more && (
              <CityPicker
                hint={cities.length ? t.far.other : undefined}
                options={options}
                busy={busy}
                choose={choose}
              />
            )}
          </div>
        )}
        <button className="far-again" onClick={locate} disabled={busy}>
          <LocateFixed />
          {t.far.again}
        </button>
        <p role="status">{busy ? t.place.loading : failed}</p>
      </div>
    </section>
  );
}

/** The scooter of vaxe rides from far cities to the empty pin of the guest. */
function Road() {
  return (
    <div className="far-road" aria-hidden="true">
      <svg viewBox="0 0 760 440" preserveAspectRatio="xMaxYMax slice">
        <circle cx="590" cy="118" r="62" fill="#ffbd57" />
        <path
          d="M0 262Q110 188 236 226T470 168T760 206V440H0Z"
          fill="#b9dccb"
        />
        <path d="M0 312Q170 236 372 272T760 232V440H0Z" fill="#84c5ae" />
        <path d="M0 372Q220 318 430 342T760 300V440H0Z" fill="#217b78" />
        <path
          className="far-way"
          d="M320 402C420 378 500 424 590 384S660 300 706 262 716 214 676 200"
          fill="none"
          stroke="#fff9e5"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="2 15"
        />
        <g fill="#ed632f" stroke="#164b4d" strokeWidth="4">
          <path d="M676 200c-15-20-22-29-22-41a22 22 0 0 1 44 0c0 12-7 21-22 41Z" />
          <circle cx="676" cy="159" r="7" fill="#fff9e5" />
        </g>
        <g transform="translate(228)" stroke="#164b4d" strokeWidth="5">
          <path
            d="M92 400c-25-34-37-49-37-69a37 37 0 0 1 74 0c0 20-12 35-37 69Z"
            fill="#fff9e5"
            strokeDasharray="9 8"
            strokeLinecap="round"
          />
          <path
            d="M92 316v30M79 323.5l26 15M105 323.5l-26 15"
            stroke="#ed632f"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/scooter.webp" alt="" width={514} height={496} />
    </div>
  );
}
