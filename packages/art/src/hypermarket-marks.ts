import "./later-colors";
import type { Drawing } from "./format";

// The round "half" mark of an item at half price.
export const halfMark: Drawing = {
  box: [0, 0, 30, 30],
  pivot: [15, 15],
  paths: [
    {
      d: "M2 15A13 13 0 1 0 28 15 13 13 0 1 0 2 15Z",
      fill: "red",
      stroke: { color: "ink", width: 3 },
    },
    {
      d: "M8.5 8.5L10.5 7V13.5M20.5 8L9.5 22.5M17.5 17.5C18 15.5 22 15.5 22 18C22 20 17.5 21.5 17.5 23H22.5",
      stroke: { color: "paper", width: 2.4, cap: "round", join: "round" },
    },
  ],
};

// The horn of the shop speaker.
export const speaker: Drawing = {
  box: [0, 0, 30, 26],
  pivot: [15, 13],
  paths: [
    {
      d: "M4 9H9L20 3V21L9 16H4A2 2 0 0 1 2 14V11A2 2 0 0 1 4 9Z",
      fill: "orange",
      stroke: { color: "ink", width: 2.6, join: "round" },
    },
    {
      d: "M7 16L9 23H13L11.5 17",
      fill: "orange-shade",
      stroke: { color: "ink", width: 2.4, join: "round" },
    },
    { d: "M24 8.5C26 10.5 26 13.5 24 15.5", stroke: { color: "ink", width: 2.6, cap: "round" } },
  ],
};

// The lightning mark of a customer in a hurry.
export const rushMark: Drawing = {
  box: [0, 0, 26, 26],
  pivot: [13, 13],
  paths: [
    {
      d: "M1.5 13A11.5 11.5 0 1 0 24.5 13 11.5 11.5 0 1 0 1.5 13Z",
      fill: "orange",
      stroke: { color: "ink", width: 3 },
    },
    { d: "M14.5 5.5L8 14H12.5L11 20.5L18 11.5H13.5Z", fill: "paper" },
  ],
};
