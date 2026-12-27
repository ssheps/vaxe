import { useState } from "react";
import { useLanguage } from "../../i18n/language";
import { fill, whenText, type EventPost } from "./model";

/** A text for a chat. It has no exact place: the link shows it to those who join. */
export function Share({
  post,
  today,
}: {
  post: EventPost;
  today: string | null;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const [result, tell] = useState<"copied" | "copyFail" | null>(null);
  const { card } = post;
  const text = fill(e.shareText, {
    title: card.title,
    when: whenText(locale, e, card.date, card.time, today, true),
    city: post.city.name,
    about: post.about,
    url: window.location.origin + "/events/" + card.id,
  }).replace(/ {2,}/g, " ");
  return (
    <div className="ev-tell">
      <strong>{e.share}</strong>
      <p className="ev-share">{text}</p>
      <button
        className="ev-dark"
        onClick={() => {
          // Over http, as on a phone in the local network, there is no clipboard.
          if (!navigator.clipboard) return tell("copyFail");
          navigator.clipboard.writeText(text).then(
            () => tell("copied"),
            () => tell("copyFail"),
          );
        }}
      >
        {result ? e[result] : e.copy}
      </button>
    </div>
  );
}
