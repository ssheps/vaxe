import Image from "next/image";
import { useContext, useEffect, useRef, type ReactNode } from "react";
import { Ground } from "../backdrop";
import "./stage.css";

/** Someone the light follows. All times are seconds from the start of the loop. */
export type Actor = {
  selector: string;
  loop: number;
  light: (seconds: number) => number;
  stands?: (seconds: number) => boolean;
};

/**
 * Living beings over the picture of a place, which the backdrop shows. The nearest
 * corner of the picture is also a layer of its own: they pass behind it.
 */
export function Stage({
  city,
  name,
  look = name,
  actors,
  back,
  children,
}: {
  city: string;
  /** The part of the day, as in the names of the pictures. */
  name: string;
  /** The class of the scene. Styles of two cities can be on one page. */
  look?: string;
  actors: Actor[];
  /** What moves in the picture itself, behind everybody. */
  back?: ReactNode;
  children: ReactNode;
}) {
  const ready = useContext(Ground);
  const stage = useRef<HTMLDivElement>(null);
  // Light changes slowly: four looks a second spare the browser a full repaint
  // of colours on every frame. The time is that of the walk, so a pause holds both.
  useEffect(() => {
    if (!ready) return;
    const look = () => {
      for (const { selector, loop, light, stands } of actors) {
        const who = stage.current?.querySelector<HTMLElement>(selector);
        const part = who?.getAnimations()[0]?.effect?.getComputedTiming();
        if (!who || part?.progress == null) continue;
        const seconds = part.progress * loop;
        who.style.setProperty("--light", light(seconds).toFixed(2));
        who.toggleAttribute("data-stands", stands?.(seconds) ?? false);
      }
    };
    look();
    const timer = setInterval(look, 250);
    return () => clearInterval(timer);
  }, [ready, actors]);
  return (
    <div
      className={`panorama promenade place living ${city} ${look}`}
      data-ready={ready || undefined}
      aria-hidden="true"
    >
      <div className="stage" ref={stage}>
        {back}
        {children}
        <Image
          className="bush"
          src={`/${city}-${name}-front.webp`}
          width={280}
          height={208}
          alt=""
          unoptimized
          loading="eager"
        />
      </div>
    </div>
  );
}

export function Layer({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg className={className} viewBox="0 0 880 384">
      {children}
    </svg>
  );
}

/** People who walk together. The browser moves and scales the whole layer. */
export function Company({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div className={"company people " + className}>
      <Layer>
        <g transform="translate(672 352)">{children}</g>
      </Layer>
    </div>
  );
}
