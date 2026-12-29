// The child on a map as a drawing, for `?look=2d`. It comes with the road, so nobody else downloads it.
import { avatar, bimo, tala } from "@laris/art/cousins";
import type { Player } from "../save/check";
import { at } from "../ui/layers";

// To the left of the stage whose box starts at (left, top).
export const childLayer = (player: Player, left: number, top: number) =>
  at([(player === "tala" ? tala : bimo).map], left - 50, top - 20 + (24 * 50) / 160, 50 / 160);

export const flatChild = { layer: childLayer, face: (player: Player) => avatar(player, 48) };
