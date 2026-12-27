import type { Place } from "../places";
import { later } from "../scene/later";
import { blurs } from "./blurs";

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
