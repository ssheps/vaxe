import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { ArrowUp, Heart, LockKeyhole } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { eventApi, reasonOf, type EventAction } from "./api";
import { around } from "./city-map";
import { Trouble } from "./dialog";
import { forgetWish, peekWish, rememberWish } from "./draft";
import { useCompany } from "./event-card";
import { Face } from "./face";
import { HowForm, HowText } from "./how-form";
import { MapView } from "./map-view";
import { fill, whenText, type EventPost as Post } from "./model";
import { lookOf } from "./pictures";
import { Share } from "./share";
import { SignIn } from "./sign-in";
import { useMe } from "./use-me";
import { useTrouble } from "./use-trouble";

/** One event: in a dialog over the city or on a page of its own. */
export function EventPost({
  id,
  today,
  returnTo,
  leaving,
  changed,
}: {
  id: string;
  today: string | null;
  returnTo: string;
  leaving: () => void;
  changed: () => void;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const { me, refresh } = useMe();
  const words = useTrouble();
  const api = useMemo(() => eventApi(locale, id), [locale, id]);
  const [post, show] = useState<Post | null>(null);
  const [trouble, fail] = useState<string | null>(null);
  const [asking, ask] = useState<"join" | "talk" | null>(null);
  const email = me?.account?.email;

  /** Null when everything went well, or the reason. */
  const act = useCallback(
    async (action: EventAction) => {
      try {
        show(await action(api));
        fail(null);
        changed();
        return null;
      } catch (error) {
        return reasonOf(error);
      }
    },
    [api, changed],
  );
  const load = useCallback(async () => {
    try {
      const fresh = await api.load();
      show(fresh);
      fail(null);
    } catch (error) {
      const reason = reasonOf(error);
      // What is already on the screen stays through a short break.
      show((old) => {
        if (!old || reason !== "offline") fail(reason);
        return old;
      });
    }
  }, [api]);
  useEffect(() => {
    let gone = false;
    const look = () => {
      if (!gone && !document.hidden) void load();
    };
    void Promise.resolve().then(look);
    const timer = setInterval(look, 12000);
    return () => {
      gone = true;
      clearInterval(timer);
    };
    // Another person sees another post.
  }, [load, email]);

  async function join() {
    if (!me?.account?.name) return ask("join");
    const reason = await act((a) => a.join());
    if (reason === "sign_in_required" || reason === "name_required") {
      await refresh();
      ask("join");
    } else {
      fail(reason);
      if (reason) void load();
    }
  }
  const signed = !!me?.account?.name;
  const known = me !== null;
  const fulfil = useEffectEvent(() => {
    const wish = peekWish();
    if (!wish || !("event" in wish) || wish.event !== id) return;
    forgetWish();
    if (signed && wish.want === "join") void join();
    else if (me?.account) ask(wish.want);
  });
  useEffect(() => {
    if (!known) return;
    const timer = setTimeout(() => fulfil());
    return () => clearTimeout(timer);
  }, [known]);

  if (asking && post)
    return (
      <SignIn
        title={
          asking === "talk"
            ? e.talkTitle
            : post.card.approve
              ? e.askTitle
              : e.joinTitle
        }
        note={
          asking === "talk"
            ? e.talkNote
            : post.card.approve
              ? e.askNote
              : e.joinNote
        }
        returnTo={returnTo}
        leaving={() => {
          rememberWish({ want: asking, event: id });
          leaving();
        }}
        done={() => {
          const want = asking;
          ask(null);
          if (want === "join") void act((a) => a.join()).then(fail);
          else void load();
        }}
      />
    );
  if (!post)
    return (
      <div className="ev-step ev-checking" role="status">
        {trouble ? <strong>{words(trouble)}</strong> : t.loading}
      </div>
    );
  return (
    <Ready
      key={email ?? ""}
      post={post}
      today={today}
      signed={signed}
      act={act}
      join={() => void join()}
      enter={() => ask("talk")}
      report={api.report}
      trouble={trouble && words(trouble)}
    />
  );
}

function Ready({
  post,
  today,
  signed,
  act,
  join,
  enter,
  report,
  trouble,
}: {
  post: Post;
  today: string | null;
  signed: boolean;
  act: (action: EventAction) => Promise<string | null>;
  join: () => void;
  enter: () => void;
  report: (reason: string) => Promise<unknown>;
  trouble: string | null;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const words = useTrouble();
  const { card, place, how, people, requests } = post;
  const [failed, fail] = useState<string | null>(null);
  const [editing, edit] = useState(false);
  const run = async (action: EventAction) => fail(await act(action));
  const over = card.phase === "past";
  const cancelled = card.status === "cancelled";
  const author = post.author.name ?? "";
  const look = lookOf(card.picture, post.city.slug, card.photo);
  return (
    <article className="ev-post" aria-labelledby="ev-post-title">
      <div className="ev-cover" style={{ background: look.bg }}>
        <span
          className={"ev-art " + look.fit}
          style={{ backgroundImage: `url("${look.src}")` }}
        />
      </div>
      <div className="ev-post-body">
        <div className="ev-main">
          <div className="ev-head">
            <h2 id="ev-post-title" className="ev-title">
              {card.title}
            </h2>
            <div className="ev-author">
              <Face name={author} />
              <span>
                <strong>
                  {card.mine ? fill(e.you, { name: author }) : author}
                </strong>
                <small>
                  {post.author.meetings
                    ? fill(e.meetings, { n: post.author.meetings })
                    : e.newcomer}
                </small>
              </span>
            </div>
          </div>
          {cancelled && (
            <p className="ev-alarm" role="status">
              {e.cancelled}
            </p>
          )}
          {(post.asksHow || editing) && (
            <HowForm
              going={card.going}
              gift={people === null}
              act={async (action) => {
                const reason = await act(action);
                if (!reason) edit(false);
                return reason;
              }}
            />
          )}
          {card.mine && how && !editing && (
            <div className="ev-tell" role="status">
              <h3>{e.told}</h3>
              <HowText how={how} />
              <button className="ev-link" onClick={() => edit(true)}>
                {e.change}
              </button>
            </div>
          )}
          {!!requests?.length && !over && !cancelled && (
            <div className="ev-tell">
              <h3>{fill(e.requests, { n: requests.length })}</h3>
              <ul className="ev-requests">
                {requests.map((person) => (
                  <li key={person.id}>
                    <Face name={person.name} />
                    <strong>{person.name}</strong>
                    <button
                      className="ev-dark"
                      aria-label={fill(e.acceptName, person)}
                      onClick={() => void run((a) => a.answer(person.id, true))}
                    >
                      {e.accept}
                    </button>
                    <button
                      className="ev-line"
                      aria-label={fill(e.refuseName, person)}
                      onClick={() =>
                        void run((a) => a.answer(person.id, false))
                      }
                    >
                      {e.refuse}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(post.asksMeeting || post.met !== null) && (
            <div className="ev-tell" role="status">
              <h3>
                {post.asksMeeting
                  ? e.metAsk
                  : post.met
                    ? e.metThanks
                    : e.metSorry}
              </h3>
              {post.asksMeeting && (
                <div className="ev-chips">
                  <button onClick={() => void run((a) => a.met(true))}>
                    {e.metYes}
                  </button>
                  <button onClick={() => void run((a) => a.met(false))}>
                    {e.metNo}
                  </button>
                </div>
              )}
            </div>
          )}
          {post.about && <p className="ev-text">{post.about}</p>}
          <Talk post={post} signed={signed} act={act} enter={enter} />
          {signed && !card.mine && <Report send={report} />}
        </div>
        <aside className="ev-side">
          <div>
            <strong className="ev-big">
              {whenText(locale, e, card.date, card.time, today, true)}
            </strong>
            <span>{place.name ?? card.area}</span>
          </div>
          <PlaceMap key={card.id} post={post} />
          {place.name === null && !over && !cancelled && (
            <small>{e.hiddenPlace}</small>
          )}
          {!card.mine && how && (
            <div className="ev-tell">
              <strong>{e.findAuthor}</strong>
              <HowText how={how} />
            </div>
          )}
          <Company post={post} signed={signed} />
          <Actions
            post={post}
            signed={signed}
            act={run}
            join={join}
            trouble={failed ? words(failed) : trouble}
          />
          {card.mine && card.phase === "upcoming" && !cancelled && (
            <Share post={post} today={today} />
          )}
        </aside>
      </div>
    </article>
  );
}

function PlaceMap({ post: { place } }: { post: Post }) {
  const at = (lat: number | null, lng: number | null) =>
    lat === null || lng === null ? null : { lat, lng };
  const pin = at(place.lat, place.lng);
  const area = at(place.areaLat, place.areaLng);
  const center = pin ?? area;
  return center ? (
    <MapView
      // Those who join get the place, those who leave lose it.
      key={pin ? "pin" : "area"}
      bounds={around(center)}
      pin={pin}
      area={pin ? null : area}
    />
  ) : null;
}

function Company({ post, signed }: { post: Post; signed: boolean }) {
  const e = useLanguage().t.events;
  const company = useCompany();
  const { card, people } = post;
  const note = !card.going
    ? card.phase !== "upcoming" || card.status !== "published"
      ? null
      : card.mine
        ? e.firstMine
        : e.first
    : !signed
      ? e.namesAfter
      : people === null
        ? e.namesHow
        : null;
  return (
    <div className="ev-company">
      <h3>{company(card.going, card.phase === "past")}</h3>
      {!!people?.length && (
        <ul>
          {people.map((name, i) => (
            <li key={i + name}>
              <Face name={name} />
              {name}
            </li>
          ))}
        </ul>
      )}
      {note && <small>{note}</small>}
    </div>
  );
}

function Actions({
  post,
  signed,
  act,
  join,
  trouble,
}: {
  post: Post;
  signed: boolean;
  act: (action: EventAction) => Promise<void>;
  join: () => void;
  trouble: string | null;
}) {
  const e = useLanguage().t.events;
  const { likes, keepLikes } = useMe();
  const { card } = post;
  const [sure, doubt] = useState(false);
  const liked = signed ? card.liked : likes.includes(card.id);
  const ahead = card.phase === "upcoming" && card.status === "published";
  let main: ReactNode;
  if (card.status === "cancelled") main = <strong>{e.cancelled}</strong>;
  else if (card.phase === "past") main = <strong>{e.over}</strong>;
  else if (post.canJoin)
    main = (
      <button className="ev-dark ev-wide" onClick={join}>
        {card.approve ? e.ask : e.join}
      </button>
    );
  else if (card.joined === "declined") main = <strong>{e.declined}</strong>;
  else if (card.joined)
    main = (
      <div role="status">
        <strong className="ev-yes">
          {card.joined === "going" ? e.badgeGoing : e.badgeAsked}
        </strong>
        {ahead && (
          <button
            className="ev-link"
            onClick={() => void act((a) => a.leave())}
          >
            {e.leave}
          </button>
        )}
      </div>
    );
  else if (card.mine && ahead)
    main = sure ? (
      <div role="group" aria-label={e.cancelSure}>
        <strong>{e.cancelSure}</strong>
        <span className="ev-chips">
          <button onClick={() => void act((a) => a.cancel())}>
            {e.cancelYes}
          </button>
          <button onClick={() => doubt(false)}>{e.cancelNo}</button>
        </span>
      </div>
    ) : (
      <button className="ev-line ev-wide" onClick={() => doubt(true)}>
        {e.cancel}
      </button>
    );
  else main = <strong>{e.badgeRunning}</strong>;
  return (
    <>
      <div className="ev-act">
        <div className="ev-act-row">
          <div className="ev-act-main">{main}</div>
          <button
            className="ev-heart"
            aria-pressed={liked}
            aria-label={signed ? e.like : e.likeGuest}
            onClick={() => {
              if (signed) void act((a) => a.like(!card.liked));
              else
                keepLikes(
                  liked
                    ? likes.filter((id) => id !== card.id)
                    : [...likes, card.id],
                );
            }}
          >
            <Heart fill={liked ? "currentColor" : "none"} />
          </button>
        </div>
        <Trouble text={trouble} />
      </div>
      {!signed && liked && <small role="status">{e.liked}</small>}
    </>
  );
}

function Talk({
  post,
  signed,
  act,
  enter,
}: {
  post: Post;
  signed: boolean;
  act: (action: EventAction) => Promise<string | null>;
  enter: () => void;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const words = useTrouble();
  const [text, type] = useState("");
  const [trouble, fail] = useState<string | null>(null);
  const { talk, card } = post;
  async function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    const reason = await act((a) => a.comment(text.trim()));
    fail(reason);
    if (!reason) type("");
  }
  return (
    <section className="ev-talk" aria-labelledby="ev-talk">
      <h3 id="ev-talk">
        {e.comments} {card.comments > 0 && <span>{card.comments}</span>}
      </h3>
      {!signed ? (
        <div className="ev-shut">
          <LockKeyhole />
          <span>
            {e.locked}
            <button className="ev-link" onClick={enter}>
              {e.signIn}
            </button>
          </span>
        </div>
      ) : (
        <>
          <ul aria-live="polite">
            {talk?.map((comment) => (
              <li key={comment.id}>
                <Face name={comment.name} />
                <div>
                  <strong>{comment.name}</strong>{" "}
                  <time dateTime={comment.at}>
                    {new Intl.DateTimeFormat(locale, {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date(comment.at))}
                  </time>
                  <p>{comment.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <form onSubmit={(event) => void send(event)}>
            <input
              className="ev-field"
              aria-label={e.say}
              placeholder={talk?.length ? e.say : e.sayFirst}
              maxLength={300}
              value={text}
              // The bar at the bottom of a phone would cover the field.
              onFocus={(event) =>
                event.currentTarget.scrollIntoView({ block: "center" })
              }
              onChange={(event) => {
                type(event.target.value);
                fail(null);
              }}
            />
            <button className="ev-dark" aria-label={e.send}>
              <ArrowUp />
            </button>
          </form>
          <Trouble text={trouble && words(trouble)} />
        </>
      )}
    </section>
  );
}

function Report({ send }: { send: (reason: string) => Promise<unknown> }) {
  const e = useLanguage().t.events;
  const words = useTrouble();
  const [step, go] = useState<"closed" | "open" | "sent">("closed");
  const [reason, type] = useState("");
  const [trouble, fail] = useState<string | null>(null);
  if (step === "sent")
    return (
      <small className="ev-report" role="status">
        {e.reportDone}
      </small>
    );
  if (step === "closed")
    return (
      <button className="ev-link ev-report" onClick={() => go("open")}>
        {e.report}
      </button>
    );
  return (
    <form
      className="ev-report ev-form-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (!reason.trim()) return;
        send(reason.trim()).then(
          () => go("sent"),
          (error: unknown) => fail(reasonOf(error)),
        );
      }}
    >
      <label>
        {e.reportHint}
        <input
          className="ev-field"
          maxLength={300}
          value={reason}
          onChange={(event) => type(event.target.value)}
        />
      </label>
      <Trouble text={trouble && words(trouble)} />
      <button className="ev-line">{e.send}</button>
    </form>
  );
}
