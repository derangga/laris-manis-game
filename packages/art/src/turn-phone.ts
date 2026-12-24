import type { Drawing } from "./format";

// All in one 320 x 220 frame around the phone's middle. Only `phone` turns, from upright to flat.
// The pool and the upright outline.
export const phoneGuide: Drawing = {
  box: [-160, -110, 320, 220],
  pivot: [0, 0],
  paths: [
    {
      d: "M-106 66C-106 73.18 -52.27 79 14 79C80.27 79 134 73.18 134 66C134 58.82 80.27 53 14 53C-52.27 53 -106 58.82 -106 66Z",
      fill: ["shade-goods", 0.61],
    },
    {
      d: "M-36 -100H36C44.84 -100 52 -92.84 52 -84V84C52 92.84 44.84 100 36 100H-36C-44.84 100 -52 92.84 -52 84V-84C-52 -92.84 -44.84 -100 -36 -100Z",
      stroke: { color: ["ink", 0.7], width: 4, cap: "round", dash: [9, 9] },
    },
  ],
};

// Drawn flat. Upright is -90 degrees.
export const phone: Drawing = {
  box: [-160, -110, 320, 220],
  pivot: [0, 0],
  paths: [
    {
      d: "M-87 -56H87C96.39 -56 104 -48.39 104 -39V39C104 48.39 96.39 56 87 56H-87C-96.39 56 -104 48.39 -104 39V-39C-104 -48.39 -96.39 -56 -87 -56Z",
      fill: "ink",
    },
    { d: "M-90 -44H88V44H-90Z", fill: "sky-low" },
    { d: "M-90 4C-50 -14 -10 -2 20 -4S70 -14 88 -2V44H-90Z", fill: "hill-near" },
    { d: "M-90 16H88V44H-90V16Z", fill: "wood-mid" },
    { d: "M-90 16H88V20H-90V16Z", fill: "wood-rim" },
    { d: "M-88 -44H-66V-32A11 7 0 0 1 -88 -32Z", fill: "red" },
    { d: "M-66 -44H-44V-32A11 7 0 0 1 -66 -32Z", fill: "cream" },
    { d: "M-44 -44H-22V-32A11 7 0 0 1 -44 -32Z", fill: "red" },
    { d: "M-22 -44H0V-32A11 7 0 0 1 -22 -32Z", fill: "cream" },
    { d: "M0 -44H22V-32A11 7 0 0 1 0 -32Z", fill: "red" },
    { d: "M22 -44H44V-32A11 7 0 0 1 22 -32Z", fill: "cream" },
    { d: "M44 -44H66V-32A11 7 0 0 1 44 -32Z", fill: "red" },
    { d: "M66 -44H88V-32A11 7 0 0 1 66 -32Z", fill: "cream" },
    {
      d: "M92.5 0C92.5 1.93 94.07 3.5 96 3.5C97.93 3.5 99.5 1.93 99.5 0C99.5 -1.93 97.93 -3.5 96 -3.5C94.07 -3.5 92.5 -1.93 92.5 0Z",
      fill: "key-edge",
    },
    { d: "M-10 -14L16 2L-10 18Z", fill: "red", stroke: { color: "ink", width: 5, join: "round" } },
  ],
};

// Oyen holds it.
export const phonePaws: Drawing = {
  box: [-160, -110, 320, 220],
  pivot: [0, 0],
  paths: [
    {
      d: "M-121 10C-121 17.73 -113.39 24 -104 24C-94.61 24 -87 17.73 -87 10C-87 2.27 -94.61 -4 -104 -4C-113.39 -4 -121 2.27 -121 10Z",
      fill: "oyen",
    },
    {
      d: "M87 10C87 17.73 94.61 24 104 24C113.39 24 121 17.73 121 10C121 2.27 113.39 -4 104 -4C94.61 -4 87 2.27 87 10Z",
      fill: "oyen",
    },
    {
      d: "M-98 5V11M-92 7V13M98 5V11M92 7V13",
      stroke: { color: "oyen-stripe", width: 3, cap: "round" },
    },
  ],
};

export const phoneArrow: Drawing = {
  box: [-160, -110, 320, 220],
  pivot: [0, 0],
  paths: [
    {
      d: "M76 -92C112 -84 132 -64 138 -34M124 -46L139 -32L150 -50",
      stroke: { color: "ink", width: 13, cap: "round", join: "round" },
    },
    {
      d: "M76 -92C112 -84 132 -64 138 -34M124 -46L139 -32L150 -50",
      stroke: { color: "smile", width: 6.5, cap: "round", join: "round" },
    },
  ],
};
