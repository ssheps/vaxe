import type { ReactNode } from "react";
import { FAR, EYE, near } from "../scene/camera.ts";
import { Layer, Stage as Living, type Actor } from "../scene/stage";
import { shore } from "./shore.ts";
import "./stage.css";

export { Company, Layer } from "../scene/stage";

/**
 * Tran Phu beach in Nha Trang looking south: Hon Tre behind the sea, Tram Huong
 * Tower on the right. art/nha-trang.mjs draws the place.
 */
export function Stage({
  name,
  actors,
  children,
}: {
  name: string;
  actors: Actor[];
  children: ReactNode;
}) {
  return (
    <Living
      city="nha-trang"
      name={name}
      look={`nha-trang-${name}`}
      actors={actors}
      back={
        <Layer>
          <path className="swash" d={swash(-26, -8)} />
          <path className="swash later" d={swash(-4, 9)} />
        </Layer>
      }
    >
      {children}
    </Living>
  );
}

/** A tongue of foam along the water, thin at the ends. */
function swash(from: number, to: number) {
  const edge = (off: number, turn: number) =>
    Array.from({ length: 33 }, (_, i) => {
      const k = i / 32;
      const z = 700 * (3000 / 700) ** k;
      const wide = Math.sin(Math.PI * k) ** 0.5;
      const middle = (from + to) / 2;
      const x =
        shore(z) +
        middle +
        (off - middle) * wide +
        turn * 5 * Math.sin(z / 47) * wide;
      return `${(FAR.x + x * near(z)).toFixed(1)} ${(FAR.y + EYE * near(z)).toFixed(1)}`;
    });
  return `M${[...edge(from, 0.4), ...edge(to, 1).reverse()].join("L")}Z`;
}
