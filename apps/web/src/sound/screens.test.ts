import { expect, test } from "bun:test";
import { musicOf } from "./screens";

// The screens of App from the shift of 6-4 to the map, and whether a download is on its way.
const calls = (screens: ReadonlyArray<readonly [screen: string, loading: boolean]>) =>
  screens.flatMap(([screen, loading]) => {
    const music = musicOf(screen, loading);
    return music === undefined ? [] : [music];
  });

test("from the end of 6-4 no map music comes before the ending, and it comes after", () => {
  // The shift and its results, the map as the ending loads, the ending, the map.
  const straight = [
    ["6-4", false],
    ["map", true],
    ["story", false],
    ["map", false],
  ] as const;
  expect(calls(straight)).toEqual(["map"]);
  // With a new badge first.
  expect(calls([["6-4", false], ["badge", false], ...straight.slice(1)])).toEqual([null, "map"]);
  // A badge that is slow to come.
  expect(calls([["map", true], ["badge", false], ...straight.slice(1)])).toEqual([null, "map"]);
  // The ending did not download: the map has its music.
  expect(
    calls([
      ["map", true],
      ["map", false],
    ]),
  ).toEqual(["map"]);
});
