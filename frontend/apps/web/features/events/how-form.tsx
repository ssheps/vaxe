import { useState } from "react";
import { useLanguage } from "../../i18n/language";
import type { EventAction } from "./api";
import { Trouble } from "./dialog";
import { fill, ways, type How, type Way } from "./model";
import { PhotoInput } from "./picture-picker";
import { useTrouble } from "./use-trouble";

export function HowForm({
  going,
  gift,
  act,
}: {
  going: number;
  /** The names are still closed and will open for the answer. */
  gift: boolean;
  act: (action: EventAction) => Promise<string | null>;
}) {
  const e = useLanguage().t.events;
  const words = useTrouble();
  const [way, pick] = useState<Way>("look");
  const [value, type] = useState("");
  const [photo, take] = useState<string | null>(null);
  const [trouble, fail] = useState<string | null>(null);
  const names = {
    look: e.wayLook,
    photo: e.wayPhoto,
    telegram: "Telegram",
    whatsapp: "WhatsApp",
    link: e.wayLink,
  };
  const hints = {
    look: e.hintLook,
    photo: "",
    telegram: e.hintTelegram,
    whatsapp: e.hintWhatsapp,
    link: e.hintLink,
  };
  async function save() {
    if (way === "photo" ? !photo : !value.trim()) return fail("how_empty");
    fail(await act((api) => api.how(way, value.trim(), photo)));
  }
  return (
    <div className="ev-tell">
      <h3>{fill(e.askHow, { n: going })}</h3>
      <p>
        {e.askHowNote} {gift && e.askHowGift}
      </p>
      <div className="ev-chips">
        {ways.map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={way === code}
            onClick={() => {
              pick(code);
              type("");
              fail(null);
            }}
          >
            {names[code]}
          </button>
        ))}
      </div>
      {way === "photo" ? (
        <PhotoInput
          add
          label={photo ? e.photoChosen : e.pickPhoto}
          chosen={take}
        />
      ) : (
        <input
          className="ev-field"
          type={way === "whatsapp" ? "tel" : "text"}
          maxLength={200}
          aria-label={names[way]}
          placeholder={hints[way]}
          aria-invalid={!!trouble}
          aria-describedby="how-error"
          value={value}
          onChange={(event) => {
            type(event.target.value);
            fail(null);
          }}
        />
      )}
      {way === "photo" && <p>{e.notePhoto}</p>}
      {way === "whatsapp" && <p>{e.noteWhatsapp}</p>}
      <Trouble id="how-error" text={trouble && words(trouble)} />
      <button className="ev-dark" onClick={() => void save()}>
        {e.saveHow}
      </button>
    </div>
  );
}

/** The answer as participants see it. */
export function HowText({ how }: { how: How }) {
  const e = useLanguage().t.events;
  const value = how.value ?? "";
  if (how.photo)
    return (
      <span
        className="ev-author-photo"
        role="img"
        aria-label={e.authorPhoto}
        style={{ backgroundImage: `url(${how.photo})` }}
      />
    );
  const link =
    how.kind === "telegram"
      ? "https://t.me/" + value.replace("@", "")
      : how.kind === "whatsapp"
        ? "https://wa.me/" + value.replace("+", "")
        : how.kind === "link" && value.startsWith("https://")
          ? value
          : null;
  return link ? (
    <a href={link} target="_blank" rel="noopener noreferrer nofollow">
      {how.kind === "telegram"
        ? "Telegram: "
        : how.kind === "whatsapp"
          ? "WhatsApp: "
          : ""}
      {value}
    </a>
  ) : (
    <span>{value}</span>
  );
}
