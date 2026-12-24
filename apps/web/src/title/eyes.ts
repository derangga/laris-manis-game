import type { Drawing } from "@laris/art/format";
import { at } from "../ui/layers";
import type { Layer } from "../ui/layers";
import "./eyes.css";

// Eyes alone, in a box around them, so a blink closes them where they are. The person's 160 x 200
// box would pull them down to its middle. Their paths are curves only, so numbers come in x, y pairs.
export function eyeLayer(eyes: Drawing, x: number, y: number, scale: number): Layer {
  const numbers = eyes.paths.flatMap(({ d }) => (d.match(/-?[\d.]+/g) ?? []).map(Number));
  const xs = numbers.filter((_, i) => i % 2 === 0);
  const ys = numbers.filter((_, i) => i % 2 === 1);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const box = [left, top, Math.max(...xs) - left, Math.max(...ys) - top] as const;
  return { ...at([{ ...eyes, box }], x, y, scale), class: "blink" };
}
