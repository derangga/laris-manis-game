import type { Drawing } from "@laris/art/format";
import { at } from "../../ui/layers";
import type { ArtView } from "./art-views";

// One part of the bakery on its own, `width` pixels wide.
export function alone(label: string, drawings: ReadonlyArray<Drawing>, width: number): ArtView {
  const { width: units, height } = at(drawings, 0, 0);
  const scale = width / units;
  return {
    label,
    width,
    height: height * scale,
    layers: [{ ...at(drawings, 0, 0, scale), left: 0, top: 0, label }],
    whole: true,
  };
}
