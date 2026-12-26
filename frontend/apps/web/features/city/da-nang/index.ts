import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import type { Drawn, Place } from "../places";
import { blurs } from "./blurs";

type Scene = Promise<{ default: Drawn }>;

/** A guest loads only the scene of this hour. Without it the empty promenade stays. */
const later = (load: () => Scene): ComponentType<{ left: number }> =>
  dynamic(() => load().catch(() => ({ default: () => null })), { ssr: false });

export const daNang: Place = {
  blurs,
  scenes: {
    predawn: later(() => import("./predawn")),
    sunrise: later(() => import("./sunrise")),
    day: later(() => import("./day")),
    late: later(() => import("./late")),
    golden: later(() => import("./golden")),
    evening: later(() => import("./evening")),
    night: later(() => import("./night")),
  },
};
