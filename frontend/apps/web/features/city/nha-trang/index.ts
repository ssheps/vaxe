import type { Place } from "../places";
import { later } from "../scene/later";
import { blurs } from "./blurs";

/** The other parts of the day show the beach until their scenes are drawn. */
export const nhaTrang: Place = {
  blurs,
  scenes: {
    sunrise: later(() => import("./sunrise")),
    late: later(() => import("./late")),
    day: later(() => import("./day")),
    night: later(() => import("./night")),
    golden: later(() => import("./golden")),
  },
};
