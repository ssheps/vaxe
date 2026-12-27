import { Heart, MessageCircle } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { fill, whenText, type EventCard } from "./model";
import { lookOf, type Look } from "./pictures";

export function Picture({ look }: { look: Look }) {
  return (
    <span className="ev-pic" style={{ background: look.bg }}>
      <span
        key={look.src}
        className={"ev-art " + look.fit}
        style={{ backgroundImage: `url("${look.src}")` }}
      />
    </span>
  );
}

/** The face of the card: the same for a real event and for a draft. */
export function CardFace({
  look,
  title,
  when,
  area,
  company,
  badge,
  comments = 0,
  likes = 0,
}: {
  look: Look;
  title: string;
  when: string;
  area: string;
  company: string;
  badge?: string | null;
  comments?: number;
  likes?: number;
}) {
  const e = useLanguage().t.events;
  return (
    <>
      <Picture look={look} />
      {badge && <span className="ev-badge">{badge}</span>}
      <span className="ev-body">
        <strong>{title}</strong>
        <span className="ev-when">{when}</span>
        <span className="ev-area">{area}</span>
        <span className="ev-counts">
          <span>{company}</span>
          {comments > 0 && (
            <i aria-hidden="true">
              <MessageCircle />
              {comments}
            </i>
          )}
          {likes > 0 && (
            <i aria-hidden="true">
              <Heart />
              {likes}
            </i>
          )}
        </span>
        {comments + likes > 0 && (
          <span className="visually-hidden">
            {fill(e.counts, { comments, likes })}
          </span>
        )}
      </span>
    </>
  );
}

export function useCompany() {
  const e = useLanguage().t.events;
  return (going: number, past = false) =>
    past
      ? fill(e.gathered, { n: going })
      : going
        ? fill(going === 1 ? e.goingOne : e.goingMany, { n: going })
        : e.idle;
}

export function CardButton({
  card,
  city,
  today,
  liked,
  open,
}: {
  card: EventCard;
  city: string;
  today: string | null;
  /** Kept in this browser until the guest signs in. */
  liked: boolean;
  open: () => void;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const company = useCompany()(card.going, card.phase === "past");
  const when = whenText(locale, e, card.date, card.time, today);
  const likes = card.likes + (liked ? 1 : 0);
  const badge =
    card.phase === "running"
      ? e.badgeRunning
      : card.mine
        ? e.badgeMine
        : card.joined === "going"
          ? e.badgeGoing
          : card.joined === "asked"
            ? e.badgeAsked
            : null;
  return (
    <button className="ev-card" onClick={open}>
      <CardFace
        look={lookOf(card.picture, city, card.photo)}
        title={card.title}
        when={when}
        area={card.area}
        company={company}
        badge={badge}
        comments={card.comments}
        likes={likes}
      />
    </button>
  );
}
