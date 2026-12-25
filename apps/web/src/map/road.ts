// The road of World 1 in the village, measured along it in units of the 844 x 390 drawing.
import { present } from "../present";
// The way over the ground, with the size of a child there. Made with the picture, by
// design/3d/warung-look-3/scripts/map.py.
import points from "./road.json";
import { SPOTS } from "./spots";

const point = (index: number) => {
  const [x = 0, y = 0, scale = 1] = present(points[index], "a point of the road");
  return { x, y, scale };
};

// How far along the road each point is. Up the picture is farther than it looks.
const lengths = [0];
for (let i = 1; i < points.length; i++) {
  const [a, b] = [point(i - 1), point(i)];
  lengths.push(present(lengths[i - 1], "a length") + Math.hypot(b.x - a.x, (b.y - a.y) * 1.5));
}
const length = (index: number) => present(lengths[index], "a length");
const END = length(points.length - 1);

/** The place `distance` along the road. `slope` is above 0 where the road comes toward the player. */
export function roadAt(distance: number) {
  const next = lengths.findIndex((far) => far > distance);
  const to = next === -1 ? points.length - 1 : Math.max(1, next);
  const [a, b] = [point(to - 1), point(to)];
  const part = Math.min(
    1,
    Math.max(0, (distance - length(to - 1)) / (length(to) - length(to - 1))),
  );
  const between = (from: number, till: number) => from + (till - from) * part;
  return {
    x: between(a.x, b.x),
    y: between(a.y, b.y),
    scale: between(a.scale, b.scale),
    slope: (b.y - a.y) / (b.x - a.x),
  };
}

// The dots on it, up to the gate.
export const DOTS = Array.from({ length: Math.floor((END - 46) / 20) }, (_, i) => 30 + i * 20);

// Where the child stands at each stage: on the road, left of its circle.
export const STANDS = SPOTS.map(([x]) => {
  let distance = 0;
  while (distance < END && roadAt(distance).x < x - 60) {
    distance++;
  }
  return distance;
});
