import type { Place } from "../places";
import { later } from "../scene/later";
import { blurs } from "./blurs";

/** Before dawn the guest sees the beach alone until its scene is drawn. */
export const nhaTrang: Place = {
  blurs,
  scenes: {
    sunrise: later(() => import("./sunrise")),
    late: later(() => import("./late")),
    day: later(() => import("./day")),
    night: later(() => import("./night")),
    golden: later(() => import("./golden")),
    evening: later(() => import("./evening")),
  },
};
