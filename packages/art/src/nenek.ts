import type { Drawing } from "./format";

export const nenek: Drawing = {
  box: [0, 0, 100, 130],
  pivot: [50, 130],
  paths: [
    {
      d: "M36 16C36 23.73 42.27 30 50 30C57.73 30 64 23.73 64 16C64 8.27 57.73 2 50 2C42.27 2 36 8.27 36 16Z",
      fill: "hair-silver",
    },
    { d: "M4 130C4 100 22 88 50 88S96 100 96 130Z", fill: "purple" },
    { d: "M36 90L50 112L64 90", fill: "cream" },
    { d: "M70 92C90 98 96 110 96 130H78C80 114 78 102 70 92Z", fill: "purple-shade" },
    { d: "M18 56C16 26 32 18 50 18S84 26 82 56Z", fill: "hair-silver" },
    {
      d: "M20 58C20 75.67 33.43 90 50 90C66.57 90 80 75.67 80 58C80 40.33 66.57 26 50 26C33.43 26 20 40.33 20 58Z",
      fill: "skin-nenek",
    },
    {
      d: "M20 52C24 34 36 30 50 30S76 34 80 52C72 40 62 38 50 38S28 40 20 52Z",
      fill: "hair-silver-light",
    },
    {
      d: "M29 58C29 62.97 33.03 67 38 67C42.97 67 47 62.97 47 58C47 53.03 42.97 49 38 49C33.03 49 29 53.03 29 58Z",
      fill: ["paper", 0.5],
      stroke: { color: "ink", width: 3 },
    },
    {
      d: "M53 58C53 62.97 57.03 67 62 67C66.97 67 71 62.97 71 58C71 53.03 66.97 49 62 49C57.03 49 53 53.03 53 58Z",
      fill: ["paper", 0.5],
      stroke: { color: "ink", width: 3 },
    },
    { d: "M47 58H53", stroke: { color: "ink", width: 3 } },
    {
      d: "M34.5 59C34.5 60.93 36.07 62.5 38 62.5C39.93 62.5 41.5 60.93 41.5 59C41.5 57.07 39.93 55.5 38 55.5C36.07 55.5 34.5 57.07 34.5 59Z",
      fill: "face-eye",
    },
    {
      d: "M58.5 59C58.5 60.93 60.07 62.5 62 62.5C63.93 62.5 65.5 60.93 65.5 59C65.5 57.07 63.93 55.5 62 55.5C60.07 55.5 58.5 57.07 58.5 59Z",
      fill: "face-eye",
    },
    { d: "M39 74C44 81 56 81 61 74", stroke: { color: "face-mouth", width: 3.5, cap: "round" } },
  ],
};

// Her hands reach outside the 100 x 130 box.
export const nenekCheer: Drawing = {
  box: [-17, 2, 134, 128],
  pivot: [50, 130],
  paths: [
    { d: "M18 116C6 104 -4 90 -5 70", stroke: { color: "purple", width: 21, cap: "round" } },
    { d: "M-5 66L-3 40", fill: "ink", stroke: { color: "skin-nenek", width: 11, cap: "round" } },
    {
      d: "M-15 72C-10 76 1 76 5.500 71",
      stroke: { color: "purple-shade", width: 4, cap: "round" },
    },
    {
      d: "M-8 28L-11 17M-3 26L-3 14M2 28L5 17M4 34L11 29",
      fill: "ink",
      stroke: { color: "skin-nenek", width: 5.5, cap: "round" },
    },
    {
      d: "M-11.5 33C-11.5 37.69 -7.69 41.5 -3 41.5C1.69 41.5 5.5 37.69 5.5 33C5.5 28.31 1.69 24.5 -3 24.5C-7.69 24.5 -11.5 28.31 -11.5 33Z",
      fill: "skin-nenek",
    },
    {
      d: "M82 116C94 104 104 90 105 70",
      stroke: { color: "purple-shade", width: 21, cap: "round" },
    },
    { d: "M105 66 103 40", fill: "ink", stroke: { color: "skin-nenek", width: 11, cap: "round" } },
    { d: "M115 72C110 76 99 76 94.5 71", stroke: { color: "purple", width: 4, cap: "round" } },
    {
      d: "M108 28 111 17M103 26V14M98 28 95 17M96 34 89 29",
      fill: "ink",
      stroke: { color: "skin-nenek", width: 5.5, cap: "round" },
    },
    {
      d: "M111.5 33C111.5 37.69 107.69 41.5 103 41.5C98.31 41.5 94.5 37.69 94.5 33C94.5 28.31 98.31 24.5 103 24.5C107.69 24.5 111.5 28.31 111.5 33Z",
      fill: "skin-nenek",
    },
    {
      d: "M36 16C36 23.73 42.27 30 50 30C57.73 30 64 23.73 64 16C64 8.27 57.73 2 50 2C42.27 2 36 8.27 36 16Z",
      fill: "hair-silver",
    },
    { d: "M4 130C4 100 22 88 50 88S96 100 96 130Z", fill: "purple" },
    { d: "M36 90L50 112L64 90", fill: "cream" },
    { d: "M70 92C90 98 96 110 96 130H78C80 114 78 102 70 92Z", fill: "purple-shade" },
    { d: "M18 56C16 26 32 18 50 18S84 26 82 56Z", fill: "hair-silver" },
    {
      d: "M20 58C20 75.67 33.43 90 50 90C66.57 90 80 75.67 80 58C80 40.33 66.57 26 50 26C33.43 26 20 40.33 20 58Z",
      fill: "skin-nenek",
    },
    {
      d: "M20 52C24 34 36 30 50 30S76 34 80 52C72 40 62 38 50 38S28 40 20 52Z",
      fill: "hair-silver-light",
    },
    {
      d: "M29 58C29 62.97 33.03 67 38 67C42.97 67 47 62.97 47 58C47 53.03 42.97 49 38 49C33.03 49 29 53.03 29 58Z",
      fill: ["paper", 0.5],
      stroke: { color: "ink", width: 3 },
    },
    {
      d: "M53 58C53 62.97 57.03 67 62 67C66.97 67 71 62.97 71 58C71 53.03 66.97 49 62 49C57.03 49 53 53.03 53 58Z",
      fill: ["paper", 0.5],
      stroke: { color: "ink", width: 3 },
    },
    { d: "M47 58H53", stroke: { color: "ink", width: 3 } },
    {
      d: "M33 60.500C35 55 41 55 43 60.500M57 60.500C59 55 65 55 67 60.500",
      stroke: { color: "face-eye", width: 3.5, cap: "round" },
    },
    {
      d: "M38 72.500H62C61 86 39 86 38 72.500Z",
      fill: "face-mouth",
      stroke: { color: "face-mouth", width: 3, join: "round" },
    },
    { d: "M43 80C47 77.500 53 77.500 57 80C54 83.500 46 83.500 43 80Z", fill: "pink" },
    {
      d: "M25 70C25 71.93 27.24 73.5 30 73.5C32.76 73.5 35 71.93 35 70C35 68.07 32.76 66.5 30 66.5C27.24 66.5 25 68.07 25 70Z",
      fill: ["face-blush", 0.35],
    },
    {
      d: "M65 70C65 71.93 67.24 73.5 70 73.5C72.76 73.5 75 71.93 75 70C75 68.07 72.76 66.5 70 66.5C67.24 66.5 65 68.07 65 70Z",
      fill: ["face-blush", 0.35],
    },
  ],
};
