import type { Place } from "../places";
import { later } from "../scene/later";
import { blurs } from "./blurs";

export const nhaTrang: Place = {
  blurs,
  scenes: {
    predawn: later(() => import("./predawn")),
    sunrise: later(() => import("./sunrise")),
    late: later(() => import("./late")),
    day: later(() => import("./day")),
    night: later(() => import("./night")),
    golden: later(() => import("./golden")),
    evening: later(() => import("./evening")),
  },
};
