import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Coffee,
  Dices,
  Flower2,
  GlassWater,
  Plus,
  Sunrise,
} from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { usualTime, type Kind } from "./event-model";
import type { SunDay } from "./sun-model";

const icons = {
  sit: GlassWater,
  games: Dices,
  coffee: Coffee,
  dawn: Sunrise,
  yoga: Flower2,
  own: Plus,
};

/** Moves by one card every six seconds and stays still once the guest touches it. */
export function IdeaRail({
  order,
  sun,
  still,
  pick,
}: {
  order: Kind[];
  sun: SunDay | null;
  still: boolean;
  pick: (kind: Kind) => void;
}) {
  const text = useLanguage().t.start;
  const rail = useRef<HTMLUListElement>(null);
  const [held, hold] = useState(false);
  const quiet = still || held;
  function move(by: number, wrap = false) {
    const list = rail.current;
    const card = list?.firstElementChild;
    if (!list || !card) return;
    const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 4;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({
      left:
        wrap && end
          ? 0
          : list.scrollLeft + by * (card.getBoundingClientRect().width + 10),
      behavior: calm ? "auto" : "smooth",
    });
  }
  useEffect(() => {
    if (quiet || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = setInterval(() => {
      if (!document.hidden) move(1, true);
    }, 6000);
    return () => clearInterval(timer);
  }, [quiet]);
  const stop = () => hold(true);
  return (
    <div
      className="ideas"
      data-still={quiet || undefined}
      onPointerEnter={stop}
      onPointerDown={stop}
      onFocus={stop}
      onWheel={stop}
    >
      <ul ref={rail}>
        {order.map((kind) => {
          const Icon = icons[kind];
          return (
            <li key={kind}>
              <button className={"idea " + kind} onClick={() => pick(kind)}>
                <Icon />
                <span>{text[kind]}</span>
                <small>
                  {kind === "own" ? text.ownHint : usualTime(kind, sun)}
                </small>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="idea-arrows">
        <button
          className="circle"
          aria-label={text.prev}
          onClick={() => move(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="circle"
          aria-label={text.next}
          onClick={() => move(1)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
