import {
  Coffee,
  Dices,
  Footprints,
  Waves,
  Bike,
  Volleyball,
  Soup,
} from "lucide-react";

export const interests = [
  { code: "coffee", icon: Coffee },
  { code: "sport", icon: Volleyball },
  { code: "games", icon: Dices },
  { code: "walks", icon: Footprints },
  { code: "beach", icon: Waves },
  { code: "food", icon: Soup },
  { code: "trips", icon: Bike },
] as const;
