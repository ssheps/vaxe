import type { ComponentType } from "react";
import type { Phase } from "./sun-model";
import { daNang } from "./da-nang";

/** Minutes left of this part of the day: the sunset goes by them. */
export type Drawn = ComponentType<{ left: number }>;
export type Place = {
  /** Tiny pictures from art/blur.mjs, one for each part of the day. */
  blurs: Record<Phase, string>;
  scenes: Record<Phase, Drawn>;
};

/**
 * Cities with their own scenes, by slug. The pictures are in public:
 * <slug>-<phase>.webp, -whole.webp for a phone and -front.webp.
 */
const places: Record<string, Place> = { "da-nang": daNang };

export const placeOf = (slug: string) =>
  Object.hasOwn(places, slug) ? places[slug] : undefined;
