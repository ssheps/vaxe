import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Coffee,
  Dices,
  Flower2,
  GlassWater,
  Plus,
  Sparkles,
  Sunrise,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "../../i18n/language";
import type { Template } from "./city-config";
import { usualTime } from "./event-model";
import { clockText, type SunDay } from "./sun-model";

const icons: Record<string, LucideIcon> = {
  sit: GlassWater,
  games: Dices,
  coffee: Coffee,
  dawn: Sunrise,
  yoga: Flower2,
  sup: Waves,
};

/** An idea from the config of the city, or null for the guest's own one. */
export function IdeaButton({
  template,
  sun,
  pick,
}: {
  template: Template | null;
  sun: SunDay | null;
  pick: () => void;
}) {
  const text = useLanguage().t.start;
  const Icon = template ? (icons[template.icon] ?? Sparkles) : Plus;
  return (
    <button className={"idea " + (template?.code ?? "own")} onClick={pick}>
      <Icon />
      <span>{template?.label ?? text.own}</span>
      <small>
        {template ? clockText(usualTime(template.time, sun)) : text.ownHint}
      </small>
    </button>
  );
}

/** Moves by one card every six seconds and stays still once the guest touches it. */
export function IdeaRail({
  still,
  children,
}: {
  still: boolean;
  children: ReactNode[];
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
        {children.map((card, i) => (
          <li key={i}>{card}</li>
        ))}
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
