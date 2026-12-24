import { expect, test } from "bun:test";
import { createPart, worldSprites } from "./puppet";
import type { Sprite, Tile } from "./sprite";

const tile: Tile = { box: [0, 0, 8, 8], pivot: [4, 4], shapes: [] };

function puppet() {
  const body = createPart({ tile, x: 100, y: 200 });
  const head = createPart({ tile, parent: body, y: -80 });
  const arm = createPart({ tile, parent: body, x: -40, y: -30, rotation: 0.5 });
  return { body, head, arm, parts: [body, head, arm] };
}
const draw = (parts: ReturnType<typeof puppet>["parts"]) =>
  worldSprites(parts, []).map((sprite: Sprite) => ({ ...sprite }));

test("moving the body moves the head and arms", () => {
  const { body, parts } = puppet();
  const before = draw(parts);
  body.x += 30;
  body.y -= 7;
  for (const [i, sprite] of draw(parts).entries()) {
    expect(sprite.x).toBe(before[i]!.x + 30);
    expect(sprite.y).toBe(before[i]!.y - 7);
  }
});

test("a child follows its parent's scale and rotation", () => {
  const { body, parts } = puppet();
  body.scaleX = 2;
  body.scaleY = 2;
  body.rotation = Math.PI / 2;
  const [, head, arm] = draw(parts);
  expect(head!.x).toBeCloseTo(260);
  expect(head!.y).toBeCloseTo(200);
  expect(head!.scaleY).toBe(2);
  expect(arm!.rotation).toBeCloseTo(Math.PI / 2 + 0.5);
});

test("a mirrored parent mirrors the child's place and rotation", () => {
  const { body, parts } = puppet();
  body.scaleX = -1;
  const arm = draw(parts)[2]!;
  expect(arm.x).toBe(140);
  expect(arm.scaleX).toBe(-1);
  expect(arm.rotation).toBe(-0.5);
});

test("a hidden part hides its children", () => {
  const { body, head, parts } = puppet();
  head.hidden = true;
  expect(draw(parts)).toHaveLength(2);
  body.hidden = true;
  expect(draw(parts)).toHaveLength(0);
});
