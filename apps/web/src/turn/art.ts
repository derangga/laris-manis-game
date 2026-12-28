// The art of TurnPhoneScreen, placed as in the mockup.
import type { Drawing } from "@laris/art/format";
import { phone, phoneArrow, phoneGuide, phonePaws } from "@laris/art/turn-phone";
import { at, fill } from "../ui/layers";
import type { Layer } from "../ui/layers";
import { oyenLayers } from "../ui/Oyen";
import { shop } from "../ui/shop";

// The counter's front, carried on to the bottom: this counter is taller than its drawing.
const front: Drawing = {
  box: [0, 0, 612, 100],
  pivot: [0, 0],
  paths: [
    { d: "M0 0H612V100H0Z", fill: "wood-front" },
    {
      d: "M100 0H103V100H100ZM203 0H206V100H203ZM306 0H309V100H306ZM409 0H412V100H409ZM512 0H515V100H512Z",
      fill: "wood-front-seam",
    },
  ],
};

// `tall` is the larger drawing, for a screen above 740px high. Without `turning`, Oyen has no phone.
export function turnLayers(
  width: number,
  height: number,
  tall: boolean,
  turning: boolean,
): Array<Layer> {
  const oyenWidth = tall ? 306 : 212;
  const scale = (tall ? 372 : 270) / 320;
  const x = width / 2;
  const y = height - (tall ? 119 : 126) - 110 * scale;
  const counter = tall ? 262 : 236;
  return [
    ...shop(width, height, counter - 6, false),
    fill([front], [0, height - (counter - 150), width, counter - 150], "none"),
    ...oyenLayers(x - oyenWidth * 0.63, height - (tall ? 240 : 212) - oyenWidth, oyenWidth),
    ...(turning
      ? [
          at([phoneGuide], x, y, scale),
          { ...at([phone], x, y, scale), class: "lm-turn" },
          at([phonePaws, phoneArrow], x, y, scale),
        ]
      : []),
  ];
}
