// The bus on the ticket that the profit of World 6 pays for (design: ART.tiketBus).
import "./later-colors";
import type { Color, Drawing, Path } from "./format";

const rect = (x: number, y: number, width: number, height: number, fill: Color): Path => ({
  d: `M${x} ${y}h${width}v${height}h${-width}Z`,
  fill,
});
const circle = (x: number, r: number, fill: Color): Path => ({
  d: `M${x - r} 0A${r} ${r} 0 1 0 ${x + r} 0 ${r} ${r} 0 1 0 ${x - r} 0Z`,
  fill,
});

export const busTicket: Drawing = {
  box: [-46, -66, 94, 78],
  pivot: [0, 0],
  paths: [
    { d: "M-42 4A46 7 0 1 0 50 4 46 7 0 1 0 -42 4Z", fill: ["shade-spot", 0.55] },
    { d: "M-42 -38C-42 -44 -38 -46 -34 -46H34C40 -46 44 -42 44 -36V0H-42Z", fill: "paper" },
    rect(-42, -14, 86, 14, "red"),
    rect(-42, -18, 86, 4, "red-shade"),
    ...[-36, -21, -6, 9, 24].map((x) => rect(x, -39, 12, 14, "town-window")),
    rect(39, -39, 5, 19, "town-window"),
    circle(-24, 8, "ink"),
    circle(-24, 3.4, "tray"),
    circle(26, 8, "ink"),
    circle(26, 3.4, "tray"),
    // The bags on the roof.
    rect(-20, -58, 38, 12, "sogan"),
    rect(-14, -62, 12, 6, "fish-shade"),
    rect(2, -61, 10, 5, "smile"),
  ],
};
