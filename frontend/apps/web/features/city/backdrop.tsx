import { createContext, useState, type ReactNode } from "react";
import Image from "next/image";
import { Sketch } from "./sketch";
import "./backdrop.css";

/** Whether the ground is painted: people must not appear before it. */
export const Ground = createContext(false);

/**
 * The place without people. It comes with the page as a tiny blurred picture, then
 * sharpens. The scene is laid over it when its code is here; if it never comes,
 * the guest still sees the city.
 */
export function Backdrop({
  name,
  blur,
  dark,
  children,
}: {
  /** The city and the part of the day, as in the names of the pictures. */
  name: string;
  blur: string;
  dark: boolean;
  children: ReactNode;
}) {
  const [state, set] = useState<"loading" | "ready" | "failed">("loading");
  if (state === "failed") return <Sketch dark={dark} />;
  return (
    <Ground.Provider value={state === "ready"}>
      <div
        className="panorama place backdrop"
        data-ready={state === "ready" || undefined}
        aria-hidden="true"
      >
        <div className="stage">
          <div className="blur" style={{ backgroundImage: `url(${blur})` }} />
          <Scenery
            name={name}
            fetchPriority="high"
            onLoad={() => set("ready")}
            onError={() => set("failed")}
          />
        </div>
      </div>
      {children}
    </Ground.Provider>
  );
}

/** A phone or an upright tablet; the same widths are in the styles. */
const UPRIGHT =
  "(max-width: 760px), (max-width: 1000px) and (orientation: portrait)";

/** On a phone the scene fills the card, so its left side does not melt away. */
export function Scenery({
  name,
  className = "",
  ...rest
}: {
  name: string;
  className?: string;
  fetchPriority?: "high";
  onLoad?: () => void;
  onError?: () => void;
}) {
  return (
    <picture>
      <source media={UPRIGHT} srcSet={`/${name}-whole.webp`} />
      <Image
        className={"scenery " + className}
        src={`/${name}.webp`}
        width={1760}
        height={768}
        alt=""
        unoptimized
        loading="eager"
        {...rest}
      />
    </picture>
  );
}
