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
 * The east bank of the Han in Da Nang looking north, the Dragon Bridge and Son
 * Tra behind it. art/da-nang.mjs draws the place and the backdrop shows it. Its
 * corner bush is also a layer of its own: people and the cat pass behind it.
 */
export function Stage({
  name,
  actors,
  lights,
  children,
}: {
  name: string;
  actors: Actor[];
  /** What shines in the picture itself, behind the water and the people. */
  lights?: ReactNode;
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
      className={`panorama promenade place da-nang ${name}`}
      data-ready={ready || undefined}
      aria-hidden="true"
    >
      <div className="stage" ref={stage}>
        {lights}
        <Layer className="gleam">
          <path d="M604 224h22M560 238h15M642 219h13M585 256h18M532 226h12" />
        </Layer>
        <Layer className="gleam later">
          <path d="M622 232h14M574 246h20M660 214h12M546 262h13M598 215h16" />
        </Layer>
        {children}
        <Image
          className="bush"
          src={`/da-nang-${name}-front.webp`}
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
