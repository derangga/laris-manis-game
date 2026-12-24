import type { Drawing } from "./format";

// The icons of the screens around the shift. The shift's own are in icons.ts.
export const iconSettings: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [
    {
      d: "M12 3V21M3 12H21M5.6 5.6L18.4 18.4M18.4 5.6L5.6 18.4",
      stroke: { color: "ink", width: 4.6, cap: "round" },
    },
    {
      d: "M4.6 12C4.6 16.09 7.91 19.4 12 19.4C16.09 19.4 19.4 16.09 19.4 12C19.4 7.91 16.09 4.6 12 4.6C7.91 4.6 4.6 7.91 4.6 12Z",
      fill: "ink",
    },
    {
      d: "M8.6 12C8.6 13.88 10.12 15.4 12 15.4C13.88 15.4 15.4 13.88 15.4 12C15.4 10.12 13.88 8.6 12 8.6C10.12 8.6 8.6 10.12 8.6 12Z",
      fill: "paper",
    },
  ],
};

export const iconBack: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [
    {
      d: "M14.5 5L7 12L14.5 19",
      stroke: { color: "ink", width: 4.4, cap: "round", join: "round" },
    },
  ],
};

export const iconClose: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [{ d: "M6 6L18 18M18 6L6 18", stroke: { color: "ink", width: 4.4, cap: "round" } }],
};

export const iconMap: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [
    {
      d: "M3 6L9 3.500L15 6L21 3.500V18L15 20.500L9 18L3 20.500ZM9 3.500V18M15 6V20.5",
      stroke: { color: "ink", width: 2.8, join: "round" },
    },
  ],
};

export const iconAgain: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [
    { d: "M19 12A7 7 0 1 1 16.5 6.6", stroke: { color: "ink", width: 3.4, cap: "round" } },
    { d: "M12.5 7.500L20 8.500L18.5 1.500Z", fill: "ink" },
  ],
};

export const iconLock: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [
    { d: "M7.5 11V7.500A4.5 4.5 0 0 1 16.5 7.500V11", stroke: { color: "ink", width: 3 } },
    {
      d: "M7 10.5H17C18.66 10.5 20 11.84 20 13.5V18.5C20 20.16 18.66 21.5 17 21.5H7C5.34 21.5 4 20.16 4 18.5L4 13.5C4 11.84 5.34 10.5 7 10.5Z",
      fill: "ink",
    },
  ],
};

export const iconSound: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [
    { d: "M3 9H7L13 4V20L7 15H3Z", fill: "ink" },
    {
      d: "M16.5 8.500C18.5 10.5 18.5 13.5 16.5 15.500M19.5 5.500C23 9 23 15 19.5 18.5",
      stroke: { color: "ink", width: 2.6, cap: "round" },
    },
  ],
};

export const iconMusic: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [
    { d: "M9 18V5L20 3V16", stroke: { color: "ink", width: 3, join: "round" } },
    {
      d: "M2 18C2 19.77 3.79 21.2 6 21.2C8.21 21.2 10 19.77 10 18C10 16.23 8.21 14.8 6 14.8C3.79 14.8 2 16.23 2 18Z",
      fill: "ink",
    },
    {
      d: "M13 16C13 17.77 14.79 19.2 17 19.2C19.21 19.2 21 17.77 21 16C21 14.23 19.21 12.8 17 12.8C14.79 12.8 13 14.23 13 16Z",
      fill: "ink",
    },
  ],
};

export const iconNoTimer: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [
    {
      d: "M3 12.8C3 17.77 7.03 21.8 12 21.8C16.97 21.8 21 17.77 21 12.8C21 7.83 16.97 3.8 12 3.8C7.03 3.8 3 7.83 3 12.8Z",
      stroke: { color: "ink", width: 2.8 },
    },
    { d: "M12 7.500V12.800H16", stroke: { color: "ink", width: 2.6, cap: "round" } },
    { d: "M2 22.500L22 3", stroke: { color: "cream", width: 4.4 } },
    { d: "M2.5 22L21.5 3.5", stroke: { color: "red", width: 2.6, cap: "round" } },
  ],
};

// More patient customers.
export const iconSmile: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12.0, 12.0],
  paths: [
    {
      d: "M2.5 12C2.5 17.25 6.75 21.5 12 21.5C17.25 21.5 21.5 17.25 21.5 12C21.5 6.75 17.25 2.5 12 2.5C6.75 2.5 2.5 6.75 2.5 12Z",
      fill: "smile",
      stroke: { color: "ink", width: 2.6 },
    },
    {
      d: "M7.4 9.600C7.4 10.48 8.12 11.2 9 11.2C9.88 11.2 10.6 10.48 10.6 9.600C10.6 8.72 9.88 8 9 8C8.12 8 7.4 8.72 7.4 9.600ZM13.4 9.600C13.4 10.48 14.12 11.2 15 11.2C15.88 11.2 16.6 10.48 16.6 9.600C16.6 8.72 15.88 8 15 8C14.12 8 13.4 8.72 13.4 9.600Z",
      fill: "ink",
    },
    {
      d: "M7.5 14C9.8 17.6 14.2 17.6 16.5 14",
      stroke: { color: "ink", width: 2.2, cap: "round" },
    },
  ],
};

// The tick of a switch that is on.
export const iconCheck: Drawing = {
  box: [0, 0, 20, 20],
  pivot: [10.0, 10.0],
  paths: [
    { d: "M3 10.5L8 15.5L17 5", stroke: { color: "paper", width: 4, cap: "round", join: "round" } },
  ],
};
