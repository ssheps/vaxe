import { useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  Expand,
  MessagesSquare,
} from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { languages } from "../../i18n/messages";
import { Modal } from "../city/modal";
import { phrases } from "./ideas";
import { dayText } from "./messages";

export function Phrasebook() {
  const { locale, translate } = useLanguage();
  const text = dayText[locale];
  const other = locale === "vi" ? "en" : "vi";
  const [flipped, setFlipped] = useState(false);
  const [index, setIndex] = useState<number | null>(null);
  const front = flipped ? other : locale;
  const back = flipped ? locale : other;
  const phrase = index === null ? undefined : phrases[index];
  return (
    <section className="phrasebook" aria-labelledby="phrases-title">
      <div className="between">
        <h2 id="phrases-title">
          <MessagesSquare />
          {text.phrases}
        </h2>
        <button
          className="switch"
          aria-pressed={flipped}
          onClick={() => setFlipped(!flipped)}
        >
          <span className="visually-hidden">{text.swap} </span>
          <span lang={front}>{languages[front]}</span>
          <b>{front.toUpperCase()}</b>
          <ArrowLeftRight />
          <span lang={back}>{languages[back]}</span>
          <b>{back.toUpperCase()}</b>
        </button>
      </div>
      <div className="cards">
        {phrases.map((item, i) => (
          <button
            className={"card phrase " + item.art}
            key={item.tag}
            onClick={() => setIndex(i)}
          >
            <span className="hashtag">
              #{translate(item.tag).toLowerCase()}
            </span>
            <Expand />
            <span key={front} className="saying" lang={front}>
              {item[front]}
            </span>
            <span className="translation" lang={back}>
              {item[back]}
            </span>
            <span className="art" aria-hidden="true" />
          </button>
        ))}
      </div>
      {phrase && index !== null && (
        <Modal close={() => setIndex(null)}>
          <small lang={other}>{languages[other]}</small>
          <div aria-live="polite" className="translation-card">
            <h2 lang={other} id="modal-title">
              {phrase[other]}
            </h2>
            <p lang={locale}>{phrase[locale]}</p>
          </div>
          <button
            className="primary"
            onClick={() => setIndex((index + 1) % phrases.length)}
          >
            {text.more}
            <ArrowRight />
          </button>
        </Modal>
      )}
    </section>
  );
}
