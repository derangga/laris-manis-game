import { bimo, tala } from "./cousin-poses";
import type { Drawing, Path } from "./format";
import { nenek } from "./nenek";

// The apron runs from its straps to its pocket, which may have a red hem after it.
function noApron(drawing: Drawing): Drawing {
  const start = drawing.paths.findIndex(({ stroke }) => stroke?.color === "red");
  let end = drawing.paths.findIndex(({ fill }) => fill === "house-a-wall");
  if (drawing.paths[end + 1]?.stroke?.color === "red") {
    end++;
  }
  return { ...drawing, paths: drawing.paths.toSpliced(start, end - start + 1) };
}

// The `map` pose walks to the warung smiling, so its brows and mouth are the happy ones.
function smiling(drawing: Drawing, [brows, mouth]: readonly [Path, Path]): Drawing {
  const paths = drawing.paths.map((path) => {
    if (path.stroke?.color === "face-brow") {
      return brows;
    }
    return path.stroke?.color === "face-mouth" ? mouth : path;
  });
  return { ...drawing, paths };
}

// Nenek gives the aprons in picture 4, so Bimo and Tala have none before that. The other parts,
// and the arms of the `rest` and `cheer` poses, are those of cousins.ts.
export const bimoPlain = {
  ...bimo,
  body: noApron(bimo.body),
  map: smiling(noApron(bimo.map), [
    {
      d: "M51.16 63.73C56.71 57.07 65.58 57.07 71.13 62.62M88.87 62.62C94.42 57.07 103.29 57.07 108.84 63.73",
      stroke: { color: "face-brow", width: 4.99, cap: "round" },
    },
    {
      d: "M57.82 106.99H102.18C101.07 129.17 58.93 129.17 57.82 106.99Z",
      fill: "face-mouth",
      stroke: { color: "face-mouth", width: 4.44, cap: "round", join: "round" },
    },
  ]),
};
export const talaPlain = {
  ...tala,
  body: noApron(tala.body),
  map: smiling(noApron(tala.map), [
    {
      d: "M51.68 54.74C56.4 48.84 64.66 48.84 69.38 53.56M90.62 53.56C95.34 48.84 103.6 48.84 108.32 54.74",
      stroke: { color: "face-brow", width: 5.31, cap: "round" },
    },
    {
      d: "M63.48 98.4H96.52C95.34 113.74 64.66 113.74 63.48 98.4Z",
      fill: "face-mouth",
      stroke: { color: "face-mouth", width: 4.72, cap: "round", join: "round" },
    },
  ]),
};

// A drop of sweat, because the warung is full.
export const nenekTired: Drawing = {
  box: [0, 0, 100, 130],
  pivot: [50, 130],
  paths: [
    ...nenek.paths.slice(0, -3),
    {
      d: "M34.5 60.5C34.5 62.43 36.07 64 38 64C39.93 64 41.5 62.43 41.5 60.5C41.5 58.57 39.93 57 38 57C36.07 57 34.5 58.57 34.5 60.5Z",
      fill: "face-eye",
    },
    {
      d: "M58.5 60.5C58.5 62.43 60.07 64 62 64C63.93 64 65.5 62.43 65.5 60.5C65.5 58.57 63.93 57 62 57C60.07 57 58.5 58.57 58.5 60.5Z",
      fill: "face-eye",
    },
    {
      d: "M30 47C33 43 38 41 43 41.500M57 41.500C62 41 67 43 70 47",
      stroke: { color: "hair-grey", width: 3, cap: "round", join: "round" },
    },
    {
      d: "M44.5 78C44.5 80.49 46.96 82.5 50 82.5C53.04 82.5 55.5 80.49 55.5 78C55.5 75.51 53.04 73.5 50 73.5C46.96 73.5 44.5 75.51 44.5 78Z",
      fill: "face-mouth",
    },
    { d: "M84 36C89 43 90 46 90 48.500A6 6 0 0 1 78 48.500C78 46 79 43 84 36Z", fill: "water" },
    {
      d: "M81.500 48.500C81.500 50.500 82.500 51.500 84 52",
      stroke: { color: "paper", width: 1.8, cap: "round", join: "round" },
    },
  ],
};

// She holds up two aprons, which reach outside the 100 x 130 box.
export const nenekGive: Drawing = {
  box: [-51, 2, 202, 139],
  pivot: [50, 130],
  paths: [
    ...nenek.paths.slice(0, -1),
    { d: "M38 72.500H62C61 86 39 86 38 72.500Z", fill: "face-mouth" },
    {
      d: "M-37.88 92.24C-37.88 75.52 -18.12 75.52 -18.12 92.24",
      stroke: { color: "red", width: 3.8, cap: "round", join: "round" },
    },
    {
      d: "M-48.52 90.72H-7.48L-5.2 133.28C-5.2 137.84 -8.24 140.12 -12.04 140.12H-43.96C-47.76 140.12 -50.8 137.84 -50.8 133.28L-48.52 90.72Z",
      fill: "cream",
    },
    {
      d: "M-15.08 90.72H-7.48L-5.2 133.28C-5.2 137.84 -8.24 140.12 -12.04 140.12H-18.12C-12.8 124.16 -12.04 107.44 -15.08 90.72Z",
      fill: ["ink", 0.1],
    },
    {
      d: "M-48.52 89.2H-40.31V96.8C-40.31 99.07 -42.15 100.9 -44.42 100.9C-46.68 100.9 -48.52 99.07 -48.52 96.8V89.2Z",
      fill: "red",
    },
    {
      d: "M-40.31 89.2H-32.1V96.8C-32.1 99.07 -33.94 100.9 -36.21 100.9C-38.47 100.9 -40.31 99.07 -40.31 96.8V89.2Z",
      fill: "paper",
    },
    {
      d: "M-32.1 89.2H-23.9V96.8C-23.9 99.07 -25.73 100.9 -28 100.9C-30.27 100.9 -32.1 99.07 -32.1 96.8V89.2Z",
      fill: "red",
    },
    {
      d: "M-23.9 89.2H-15.69V96.8C-15.69 99.07 -17.53 100.9 -19.79 100.9C-22.06 100.9 -23.9 99.07 -23.9 96.8L-23.9 89.2Z",
      fill: "paper",
    },
    {
      d: "M-15.69 89.2H-7.48V96.8C-7.48 99.07 -9.32 100.9 -11.58 100.9C-13.85 100.9 -15.69 99.07 -15.69 96.8V89.2Z",
      fill: "red",
    },
    {
      d: "M-39.4 115.8H-16.6V125.68C-16.6 128.72 -18.88 130.24 -21.16 130.24H-34.84C-37.12 130.24 -39.4 128.72 -39.4 125.68V115.8Z",
      fill: "house-a-wall",
    },
    {
      d: "M-39.4 115.04H-16.6",
      stroke: { color: "red", width: 2.74, cap: "round", join: "round" },
    },
    {
      d: "M14 116C4 116 -6 110 -13 98",
      stroke: { color: "purple", width: 20, cap: "round", join: "round" },
    },
    {
      d: "M-21 98C-18 93 -11 90 -5 92",
      stroke: { color: "purple-shade", width: 4, cap: "round", join: "round" },
    },
    {
      d: "M-15 92L-22 82",
      stroke: { color: "skin-nenek", width: 11, cap: "round", join: "round" },
    },
    {
      d: "M-35 77C-35 81.14 -30.97 84.5 -26 84.5C-21.03 84.5 -17 81.14 -17 77C-17 72.86 -21.03 69.5 -26 69.5C-30.97 69.5 -35 72.86 -35 77Z",
      fill: "skin-nenek",
    },
    {
      d: "M-30 75V80M-25.500 74V80",
      stroke: { color: "skin-kid", width: 1.4, cap: "round", join: "round" },
    },
    {
      d: "M137.88 92.24C137.88 75.52 118.12 75.52 118.12 92.24",
      stroke: { color: "red", width: 3.8, cap: "round", join: "round" },
    },
    {
      d: "M148.52 90.72H107.48L105.2 133.28C105.2 137.84 108.24 140.12 112.04 140.12H143.96C147.76 140.12 150.8 137.84 150.8 133.28L148.52 90.72Z",
      fill: "cream",
    },
    {
      d: "M115.08 90.72H107.48L105.2 133.28C105.2 137.84 108.24 140.12 112.04 140.12H118.12C112.8 124.16 112.04 107.44 115.08 90.72Z",
      fill: ["ink", 0.1],
    },
    {
      d: "M148.52 89.2H140.31V96.8C140.31 99.07 142.15 100.9 144.42 100.9C146.68 100.9 148.52 99.07 148.52 96.8V89.2Z",
      fill: "red",
    },
    {
      d: "M140.31 89.2H132.1V96.8C132.1 99.07 133.94 100.9 136.21 100.9C138.47 100.9 140.31 99.07 140.31 96.8V89.2Z",
      fill: "paper",
    },
    {
      d: "M132.1 89.2H123.9V96.8C123.9 99.07 125.73 100.9 128 100.9C130.27 100.9 132.1 99.07 132.1 96.8V89.2Z",
      fill: "red",
    },
    {
      d: "M123.9 89.2H115.69V96.8C115.69 99.07 117.53 100.9 119.79 100.9C122.06 100.9 123.9 99.07 123.9 96.8V89.2Z",
      fill: "paper",
    },
    {
      d: "M115.69 89.2H107.48V96.8C107.48 99.07 109.32 100.9 111.58 100.9C113.85 100.9 115.69 99.07 115.69 96.8V89.2Z",
      fill: "red",
    },
    {
      d: "M139.4 115.8H116.6V125.68C116.6 128.72 118.88 130.24 121.16 130.24H134.84C137.12 130.24 139.4 128.72 139.4 125.68V115.8Z",
      fill: "house-a-wall",
    },
    {
      d: "M139.4 115.04H116.6",
      stroke: { color: "red", width: 2.74, cap: "round", join: "round" },
    },
    {
      d: "M86 116C96 116 106 110 113 98",
      stroke: { color: "purple-shade", width: 20, cap: "round", join: "round" },
    },
    {
      d: "M121 98C118 93 111 90 105 92",
      stroke: { color: "purple", width: 4, cap: "round", join: "round" },
    },
    {
      d: "M115 92 122 82",
      stroke: { color: "skin-nenek", width: 11, cap: "round", join: "round" },
    },
    {
      d: "M135 77C135 81.14 130.97 84.5 126 84.5C121.03 84.5 117 81.14 117 77C117 72.86 121.03 69.5 126 69.5C130.97 69.5 135 72.86 135 77Z",
      fill: "skin-nenek",
    },
    {
      d: "M130 75V80M125.5 74V80",
      stroke: { color: "skin-kid", width: 1.4, cap: "round", join: "round" },
    },
  ],
};

// Folded out, held by its neck band. The pivot is the top of the band.
export const apron: Drawing = {
  box: [-30, 5, 60, 82],
  pivot: [0, 0],
  paths: [
    {
      d: "M-13 24C-13 2 13 2 13 24",
      stroke: { color: "red", width: 5, cap: "round", join: "round" },
    },
    { d: "M-27 22H27L30 78C30 84 26 87 21 87H-21C-26 87 -30 84 -30 78Z", fill: "cream" },
    { d: "M17 22H27L30 78C30 84 26 87 21 87H13C20 66 21 44 17 22Z", fill: ["ink", 0.1] },
    { d: "M-27 20H-16.2V30A5.4 5.4 0 0 1 -27 30Z", fill: "red" },
    { d: "M-16.2 20H-5.399999999999999V30A5.4 5.4 0 0 1 -16.2 30Z", fill: "paper" },
    {
      d: "M-5.399999999999999 20H5.400000000000002V30A5.4 5.4 0 0 1 -5.399999999999999 30Z",
      fill: "red",
    },
    {
      d: "M5.400000000000006 20H16.200000000000006V30A5.4 5.4 0 0 1 5.400000000000006 30Z",
      fill: "paper",
    },
    {
      d: "M16.200000000000003 20H27.000000000000004V30A5.4 5.4 0 0 1 16.200000000000003 30Z",
      fill: "red",
    },
    { d: "M-15 55H15V68C15 72 12 74 9 74H-9C-12 74 -15 72 -15 68Z", fill: "house-a-wall" },
    { d: "M-15 54H15", stroke: { color: "red", width: 3.6, cap: "round", join: "round" } },
  ],
};

// Dead, with a sad face on its screen.
export const calculatorOff: Drawing = {
  box: [0, 0, 92, 120],
  pivot: [46, 120],
  paths: [
    {
      d: "M12 0H80C86.63 0 92 5.37 92 12V108C92 114.63 86.63 120 80 120H12C5.37 120 0 114.63 0 108V12C0 5.37 5.37 0 12 0Z",
      fill: "peci",
    },
    {
      d: "M18 0H80C86.63 0 92 5.37 92 12V108C92 114.63 86.63 120 80 120H18C11.37 120 6 114.63 6 108V12C6 5.37 11.37 0 18 0Z",
      fill: "peci-light",
    },
    {
      d: "M21 12H75C77.76 12 80 14.24 80 17V33C80 35.76 77.76 38 75 38H21C18.24 38 16 35.76 16 33V17C16 14.24 18.24 12 21 12Z",
      fill: "key-off-ink",
      stroke: { color: "ink", width: 3 },
    },
    {
      d: "M34 30C40 21 56 21 62 30",
      stroke: { color: "hair-grey", width: 3, cap: "round", join: "round" },
    },
    {
      d: "M36.8 19C36.8 20.22 37.78 21.2 39 21.2C40.22 21.2 41.2 20.22 41.2 19C41.2 17.78 40.22 16.8 39 16.8C37.78 16.8 36.8 17.78 36.8 19Z",
      fill: "hair-grey",
    },
    {
      d: "M54.8 19C54.8 20.22 55.78 21.2 57 21.2C58.22 21.2 59.2 20.22 59.2 19C59.2 17.78 58.22 16.8 57 16.8C55.78 16.8 54.8 17.78 54.8 19Z",
      fill: "hair-grey",
    },
    {
      d: "M20 50H30C32.21 50 34 51.79 34 54V62C34 64.21 32.21 66 30 66H20C17.79 66 16 64.21 16 62V54C16 51.79 17.79 50 20 50Z",
      fill: "paper",
    },
    {
      d: "M42 50H52C54.21 50 56 51.79 56 54V62C56 64.21 54.21 66 52 66H42C39.79 66 38 64.21 38 62V54C38 51.79 39.79 50 42 50Z",
      fill: "paper",
    },
    {
      d: "M64 50H74C76.21 50 78 51.79 78 54V62C78 64.21 76.21 66 74 66H64C61.79 66 60 64.21 60 62V54C60 51.79 61.79 50 64 50Z",
      fill: "smile",
    },
    {
      d: "M20 71H30C32.21 71 34 72.79 34 75V83C34 85.21 32.21 87 30 87H20C17.79 87 16 85.21 16 83V75C16 72.79 17.79 71 20 71Z",
      fill: "paper",
    },
    {
      d: "M42 71H52C54.21 71 56 72.79 56 75V83C56 85.21 54.21 87 52 87H42C39.79 87 38 85.21 38 83V75C38 72.79 39.79 71 42 71Z",
      fill: "paper",
    },
    {
      d: "M64 71H74C76.21 71 78 72.79 78 75V83C78 85.21 76.21 87 74 87H64C61.79 87 60 85.21 60 83V75C60 72.79 61.79 71 64 71Z",
      fill: "smile",
    },
    {
      d: "M20 92H30C32.21 92 34 93.79 34 96V104C34 106.21 32.21 108 30 108H20C17.79 108 16 106.21 16 104V96C16 93.79 17.79 92 20 92Z",
      fill: "paper",
    },
    {
      d: "M42 92H52C54.21 92 56 93.79 56 96V104C56 106.21 54.21 108 52 108H42C39.79 108 38 106.21 38 104V96C38 93.79 39.79 92 42 92Z",
      fill: "paper",
    },
    {
      d: "M64 92H74C76.21 92 78 93.79 78 96V104C78 106.21 76.21 108 74 108H64C61.79 108 60 106.21 60 104V96C60 93.79 61.79 92 64 92Z",
      fill: "red",
    },
  ],
};

// Its shadow on the counter. Draw it first.
export const calculatorPool: Drawing = {
  box: [3, 101.31, 99, 31.62],
  pivot: [46, 120],
  paths: [
    {
      d: "M3.68 117.12A48.76 15.81 0 1 0 101.2 117.12A48.76 15.81 0 1 0 3.68 117.12Z",
      fill: {
        kind: "radial",
        center: [52.44, 117.12],
        radius: [48.76, 15.81],
        stops: [
          [0, "shade-goods"],
          [1, ["shade-goods", 0]],
        ],
      },
    },
  ],
};

// The candy of Nenek's sum. Nobody buys it.
export const candy: Drawing = {
  box: [0, 6, 78, 50],
  pivot: [39, 31],
  paths: [
    { d: "M16 31L2 15C-1 24 -1 38 2 47ZM62 31L76 15C79 24 79 38 76 47Z", fill: "pink" },
    {
      d: "M62 31L77.500 24C78.500 31 78 41 76 47ZM16 31L0 38C0.300 42 1 45 2 47Z",
      fill: "pink-deep",
    },
    {
      d: "M12 31C12 42.6 24.09 52 39 52C53.91 52 66 42.6 66 31C66 19.4 53.91 10 39 10C24.09 10 12 19.4 12 31Z",
      fill: "pink",
    },
    {
      d: "M28 11.800C36 22 36 40 28 50.200C32 51.700 36 52.200 40 52C48 40 48 22 40 10C36 9.900 32 10.400 28 11.800Z",
      fill: "cream",
    },
    { d: "M50 12.200C60 15.500 66 23 66 31S58 48 48 51C56 40 57 24 50 12.200Z", fill: "pink-deep" },
    {
      d: "M19 26C20.500 22 23 19.500 26 18",
      stroke: { color: ["paper", 0.85], width: 4, cap: "round", join: "round" },
    },
  ],
};

// The bubble of Nenek's sum, with the two circles that lead down to her. The screen puts the egg,
// the candy and the numbers on it. `small` is for a 640 x 360 screen.
export function thoughtBubble(small = false): Drawing {
  const [width, height, big, little] = small ? [204, 56, 20, 8] : [244, 64, 30, 16];
  const circle = (x: number, y: number, rx: number, ry: number) =>
    `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
  const r = height / 2 - 1.5;
  const bubble = `M${1.5 + r} 1.5H${width - 1.5 - r}a${r} ${r} 0 0 1 0 ${r * 2}H${1.5 + r}a${r} ${r} 0 0 1 0 ${-r * 2}Z`;
  const paint: Omit<Path, "d"> = { fill: "paper", stroke: { color: "ink", width: 3 } };
  return {
    box: [0, 0, width, height + 31],
    pivot: [0, 0],
    paths: [
      { d: bubble, ...paint },
      { d: circle(big + 8.5, height + 11.5, 7, 6), ...paint },
      { d: circle(little + 5.5, height + 26, 4, 3.5), ...paint },
    ],
  };
}
