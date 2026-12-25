import "./later-colors";
import type { Drawing } from "./format";

// The goods of World 2, in the box of goods.ts, which also has the soft shadow under them.
export const bananas: Drawing = {
  box: [0, 0, 78, 80],
  pivot: [39, 80],
  paths: [
    {
      d: "M34 12C16 26 8 50 16 68C24 70 28 66 28 60C24 44 30 28 42 16Z",
      fill: "banana",
      stroke: { color: "banana-line", width: 2 },
    },
    {
      d: "M36 12C28 32 28 56 40 74C48 74 52 69 50 62C42 48 40 32 46 16Z",
      fill: "banana-light",
      stroke: { color: "banana-line", width: 2 },
    },
    {
      d: "M40 12C42 34 50 52 64 66C72 64 73 57 69 52C56 42 50 28 50 14Z",
      fill: "banana",
      stroke: { color: "banana-line", width: 2 },
    },
    { d: "M34 14L38 2H48L51 16Z", fill: "banana-stem" },
  ],
};

export const fish: Drawing = {
  box: [0, 0, 78, 80],
  pivot: [39, 80],
  paths: [
    { d: "M4 70C16 62 60 60 76 68C70 78 14 82 4 70Z", fill: "palm-leaf-shade" },
    { d: "M4 70C16 64 60 63 76 68C64 72 16 75 4 70Z", fill: "palm-leaf" },
    { d: "M30 33C38 22 48 22 54 30L48 40Z", fill: "fish-shade" },
    {
      d: "M3 49C13 30 42 28 56 44C62 40 68 33 75 30C71 42 71 54 76 67C68 64 62 58 56 54C42 70 13 68 3 49Z",
      fill: "fish",
    },
    { d: "M6 53C18 60 40 60 56 54C42 70 13 68 3 49C4 51 5 52 6 53Z", fill: "fish-belly" },
    {
      d: "M56 44C62 40 68 33 75 30C71 42 71 54 76 67C68 64 62 58 56 54C54 50 54 47 56 44Z",
      fill: "fish-shade",
    },
    {
      d: "M23 37C28 44 28 54 23 61",
      stroke: { color: "fish-shade", width: 3, cap: "round", join: "round" },
    },
    {
      d: "M33 45C35 47 35 50 33 52M41 45C43 47 43 50 41 52",
      stroke: { color: "fish-shade", width: 2.4, cap: "round", join: "round" },
    },
    {
      d: "M10.5 46C10.5 48.49 12.51 50.5 15 50.5C17.49 50.5 19.5 48.49 19.5 46C19.5 43.51 17.49 41.5 15 41.5C12.51 41.5 10.5 43.51 10.5 46Z",
      fill: "paper",
    },
    {
      d: "M12.1 46C12.1 47.33 13.17 48.4 14.5 48.4C15.83 48.4 16.9 47.33 16.9 46C16.9 44.67 15.83 43.6 14.5 43.6C13.17 43.6 12.1 44.67 12.1 46Z",
      fill: "face-eye",
    },
  ],
};

export const coconut: Drawing = {
  box: [0, 0, 78, 80],
  pivot: [39, 80],
  paths: [
    { d: "M46 4C66 4 77 20 76 38C75 56 62 66 46 66S16 56 16 36C16 18 28 4 46 4Z", fill: "shell" },
    { d: "M62 9C72 15 77 26 76 38C75 56 62 66 46 66C66 54 72 28 62 9Z", fill: "shell-shade" },
    {
      d: "M30 14C34 10 38 9 42 9M24 24C25 21 26 19 28 17",
      stroke: { color: "coconut", width: 2.6, cap: "round", join: "round" },
    },
    {
      d: "M47 17C47 18.66 48.34 20 50 20C51.66 20 53 18.66 53 17C53 15.34 51.66 14 50 14C48.34 14 47 15.34 47 17Z",
      fill: "shell-shade",
    },
    {
      d: "M56 20C56 21.66 57.34 23 59 23C60.66 23 62 21.66 62 20C62 18.34 60.66 17 59 17C57.34 17 56 18.34 56 20Z",
      fill: "shell-shade",
    },
    {
      d: "M50 25C50 26.66 51.34 28 53 28C54.66 28 56 26.66 56 25C56 23.34 54.66 22 53 22C51.34 22 50 23.34 50 25Z",
      fill: "shell-shade",
    },
    {
      d: "M2 55C2 68.26 14.09 79 29 79C43.91 79 56 68.26 56 55C56 41.74 43.91 31 29 31C14.09 31 2 41.74 2 55Z",
      fill: "shell-shade",
    },
    {
      d: "M4 54C4 65.6 14.74 75 28 75C41.26 75 52 65.6 52 54C52 42.4 41.26 33 28 33C14.74 33 4 42.4 4 54Z",
      fill: "paper",
    },
    {
      d: "M13 55C13 62.46 20.16 68.5 29 68.5C37.84 68.5 45 62.46 45 55C45 47.54 37.84 41.5 29 41.5C20.16 41.5 13 47.54 13 55Z",
      fill: "key-soft",
    },
    { d: "M17 51C19 46 23 43 28 42", stroke: { color: "paper", width: 3, cap: "round" } },
  ],
};

export const corn: Drawing = {
  box: [0, 0, 78, 80],
  pivot: [39, 80],
  paths: [
    { d: "M39 3C54 3 59 24 57 48C56 66 49 77 39 77S22 66 21 48C19 24 24 3 39 3Z", fill: "corn" },
    {
      d: "M22 26H56M21 36H57.500M21 46H57M22 56H56M25 16H53M31 6.500V60M39 4V64M47 6.500V60",
      stroke: { color: ["corn-line", 0.75], width: 1.8, cap: "round", join: "round" },
    },
    {
      d: "M49 7C57 15 58.500 32 57 48C56 66 49 77 39 77C52 62 54 30 49 7Z",
      fill: ["corn-line", 0.45],
    },
    { d: "M40 79C18 80 5 60 6 30C22 36 33 54 40 79Z", fill: "palm-leaf" },
    { d: "M38 79C60 80 73 60 72 30C56 36 45 54 38 79Z", fill: "palm-leaf-shade" },
    {
      d: "M14 42C22 50 30 62 35 75",
      stroke: { color: "palm-leaf-shade", width: 2, cap: "round", join: "round" },
    },
    {
      d: "M64 42C56 50 48 62 43 75",
      stroke: { color: "green-deep", width: 2, cap: "round", join: "round" },
    },
  ],
};

export const carrots: Drawing = {
  box: [0, 0, 78, 80],
  pivot: [39, 80],
  paths: [
    {
      d: "M51.63 31.05C54.11 21.31 52.4 14.31 48.13 8.49M51.63 31.05C55.73 19.77 57.79 14.14 60.78 8.84M51.63 31.05C56.93 22.34 62.74 18.07 69.4 17.3",
      stroke: { color: "palm-leaf", width: 5, cap: "round", join: "round" },
    },
    {
      d: "M53.85 30.79C58.47 23.96 63.93 20.63 70.6 19.86",
      stroke: { color: "palm-leaf-shade", width: 4, cap: "round", join: "round" },
    },
    {
      d: "M39.67 28.83C42.4 21.31 64.96 29.52 62.22 37.03 56.06 53.95 43.59 70.69 33.5 80.85 32.31 66.59 33.51 45.74 39.67 28.83Z",
      fill: "carrot",
    },
    {
      d: "M57.49 29.57C60.94 31.78 63.25 34.21 62.22 37.03 56.06 53.95 43.59 70.69 33.5 80.85 43.07 66.25 52.73 48.48 57.49 29.57Z",
      fill: "carrot-shade",
    },
    {
      d: "M39.75 37.37L47.27 40.11M37.87 48.39L44.45 50.78M36.93 59.75L41.62 61.46",
      stroke: { color: "carrot-shade", width: 2, cap: "round", join: "round" },
    },
    {
      d: "M26.37 31.05C22.01 22 16.2 17.73 9.19 16.02M26.37 31.05C22.27 19.77 20.21 14.14 19.1 8.16M26.37 31.05C24.83 20.97 26.54 13.96 31.15 9.09",
      stroke: { color: "palm-leaf", width: 5, cap: "round", join: "round" },
    },
    {
      d: "M27.91 29.43C27.05 21.23 29.1 15.16 33.71 10.29",
      stroke: { color: "palm-leaf-shade", width: 4, cap: "round", join: "round" },
    },
    {
      d: "M15.78 37.03C13.04 29.52 35.6 21.31 38.33 28.83 44.49 45.74 45.69 66.59 44.5 80.85 34.41 70.69 21.94 53.95 15.78 37.03Z",
      fill: "carrot",
    },
    {
      d: "M29.91 26.15C33.97 25.62 37.31 26.01 38.33 28.83 44.49 45.74 45.69 66.59 44.5 80.85 42.44 63.51 38.42 43.69 29.91 26.15Z",
      fill: "carrot-shade",
    },
    {
      d: "M21.33 43.53L28.85 40.79M26.98 53.18L33.55 50.78M33.56 62.49L38.26 60.78",
      stroke: { color: "carrot-shade", width: 2, cap: "round", join: "round" },
    },
    {
      d: "M39 26C38 16 34 10 28 6M39 26C39 14 39 8 40 2M39 26C41 16 45 10 51 7",
      stroke: { color: "palm-leaf", width: 5, cap: "round", join: "round" },
    },
    {
      d: "M41 25C43 17 47 12 53 9",
      stroke: { color: "palm-leaf-shade", width: 4, cap: "round", join: "round" },
    },
    { d: "M27 28C27 20 51 20 51 28 51 46 45 66 39 79 33 66 27 46 27 28Z", fill: "carrot" },
    {
      d: "M44 22.6C48 23.5 51 25 51 28 51 46 45 66 39 79 43 62 46 42 44 22.6Z",
      fill: "carrot-shade",
    },
    {
      d: "M30 36H38M32 47H39M35 58H40",
      stroke: { color: "carrot-shade", width: 2, cap: "round", join: "round" },
    },
  ],
};

export const tomatoes: Drawing = {
  box: [0, 0, 78, 80],
  pivot: [39, 80],
  paths: [
    { d: "M39 24C58 14 75 28 73 50C71 70 56 79 39 79S7 70 5 50C3 28 20 14 39 24Z", fill: "tomato" },
    {
      d: "M59 19.6C70 24 74 36 73 50C71 70 56 79 39 79C60 70 68 42 59 19.6Z",
      fill: "tomato-shade",
    },
    {
      d: "M15 44C15 36 18 31 23 29",
      stroke: { color: ["paper", 0.75], width: 5, cap: "round", join: "round" },
    },
    {
      d: "M39 26C30 34 23 33 18 28C24 24 28 21 33 21C31 16 30 13 27 9C34 11 37 14 39 18C41 14 45 11 52 9C48 13 46 17 45 21C50 21 55 24 60 28C54 33 47 34 39 26Z",
      fill: "palm-leaf",
    },
    {
      d: "M39 26C41 14 45 11 52 9C48 13 46 17 45 21C50 21 55 24 60 28C54 33 47 34 39 26Z",
      fill: "palm-leaf-shade",
    },
    { d: "M39 20V10", stroke: { color: "palm-leaf-shade", width: 5, cap: "round", join: "round" } },
  ],
};

export const chilies: Drawing = {
  box: [0, 0, 78, 80],
  pivot: [39, 80],
  paths: [
    {
      d: "M15.07 23.03C14.2 14.83 32.03 17.33 29.92 25.11 27.85 47.04 19.84 68.13 2.04 79.77 9.5 62.64 13.27 42.97 15.07 23.03Z",
      fill: "red",
    },
    {
      d: "M25.75 18.87C29.63 20.02 30.54 22.17 29.92 25.11 27.85 47.04 19.84 68.13 2.04 79.77 16.15 65.59 24.17 44.5 25.75 18.87Z",
      fill: "red-shade",
    },
    {
      d: "M18.19 29.52C16.8 39.43 14.7 47.21 11.6 54.85",
      stroke: { color: ["paper", 0.6], width: 2.6, cap: "round", join: "round" },
    },
    {
      d: "M14.22 21.9C15.47 12.98 32.3 15.35 31.05 24.26 26.52 20.6 19.59 19.62 14.22 21.9Z",
      fill: "palm-leaf",
    },
    {
      d: "M23.96 17.21C24.66 12.26 27.06 9.56 31.3 8.14",
      stroke: { color: "palm-leaf-shade", width: 4, cap: "round", join: "round" },
    },
    {
      d: "M55.04 22.73C52.21 14.98 70.11 13.1 69.96 21.16 73.25 42.94 70.58 65.34 56.13 80.94 59.22 62.51 58.12 42.52 55.04 22.73Z",
      fill: "red",
    },
    {
      d: "M64.4 16.12C68.44 16.3 69.84 18.16 69.96 21.16 73.25 42.94 70.58 65.34 56.13 80.94 66.39 63.77 69.06 41.37 64.4 16.12Z",
      fill: "red-shade",
    },
    {
      d: "M59.64 28.28C60.69 38.23 60.53 46.29 59.38 54.45",
      stroke: { color: ["paper", 0.6], width: 2.6, cap: "round", join: "round" },
    },
    {
      d: "M53.94 21.84C53 12.89 69.91 11.11 70.85 20.06 65.56 17.6 58.6 18.34 53.94 21.84Z",
      fill: "palm-leaf",
    },
    {
      d: "M62.26 14.93C61.74 9.96 63.42 6.77 67.18 4.36",
      stroke: { color: "palm-leaf-shade", width: 4, cap: "round", join: "round" },
    },
    {
      d: "M36 18.76C34.28 10.69 52.27 11.32 51 19.28 51.23 41.3 45.46 63.11 28.98 76.55 34.61 58.73 36.31 38.78 36 18.76Z",
      fill: "red",
    },
    {
      d: "M46.19 13.51C50.17 14.25 51.3 16.29 51 19.28 51.23 41.3 45.46 63.11 28.98 76.55 41.53 60.97 47.3 39.16 46.19 13.51Z",
      fill: "red-shade",
    },
    {
      d: "M39.79 24.89C39.44 34.89 38.16 42.85 35.89 50.77",
      stroke: { color: ["paper", 0.6], width: 2.6, cap: "round", join: "round" },
    },
    {
      d: "M35.04 17.72C35.35 8.73 52.34 9.32 52.03 18.31 47.14 15.14 40.14 14.9 35.04 17.72Z",
      fill: "palm-leaf",
    },
    {
      d: "M44.24 12.04C44.42 7.04 46.52 4.11 50.59 2.25",
      stroke: { color: "palm-leaf-shade", width: 4, cap: "round", join: "round" },
    },
  ],
};
