// The warung itself, apart from its set, because the title screen shows it too.
import {
  awning,
  awningShade,
  backdrop,
  counter,
  postLeft,
  postRight,
  snacks,
} from "@laris/art/scene";
import type { ShopArt } from "./set";

export const warungShop: ShopArt = {
  back: [backdrop],
  postLeft,
  postRight,
  awningShade,
  hang: snacks,
  counter,
  awning,
};
