import type { ColorName } from "./colors";
import type { Drawing, Path } from "./format";

// Every part is drawn in the design's 160 x 200 person box.
export const eyes: Drawing = {
  box: [58, 71, 44, 14],
  pivot: [80, 78],
  paths: [
    {
      d: "M58.5 78C58.5 81.87 60.96 85 64 85C67.04 85 69.5 81.87 69.5 78C69.5 74.13 67.04 71 64 71C60.96 71 58.5 74.13 58.5 78Z",
      fill: "face-eye",
    },
    {
      d: "M90.5 78C90.5 81.87 92.96 85 96 85C99.04 85 101.5 81.87 101.5 78C101.5 74.13 99.04 71 96 71C92.96 71 90.5 74.13 90.5 78Z",
      fill: "face-eye",
    },
    {
      d: "M64 75C64 76.1 64.9 77 66 77C67.1 77 68 76.1 68 75C68 73.9 67.1 73 66 73C64.9 73 64 73.9 64 75Z",
      fill: "paper",
    },
    {
      d: "M96 75C96 76.1 96.9 77 98 77C99.1 77 100 76.1 100 75C100 73.9 99.1 73 98 73C96.9 73 96 73.9 96 75Z",
      fill: "paper",
    },
  ],
};

export const faceCalm: Drawing = {
  box: [54, 58, 52, 51],
  pivot: [80, 114],
  paths: [
    {
      d: "M56 64C60 60 67 60 71 63M89 63C93 60 100 60 104 64",
      stroke: { color: "face-brow", width: 4, cap: "round" },
    },
    {
      d: "M68 101C74 108 86 108 92 101",
      stroke: { color: "face-mouth", width: 4, cap: "round", join: "round" },
    },
  ],
};

export const faceSad: Drawing = {
  box: [53, 53, 54, 55],
  pivot: [80, 114],
  paths: [
    {
      d: "M55 61C59 55 67 54 72 58M89 64C94 62 100 62 105 65",
      stroke: { color: "face-brow", width: 4, cap: "round" },
    },
    {
      d: "M70 103C74 99 78 99 81 103S88 106 92 102",
      stroke: { color: "face-mouth", width: 4, cap: "round", join: "round" },
    },
  ],
};

export const faceHappy: Drawing = {
  box: [54, 58, 52, 54],
  pivot: [80, 114],
  paths: [
    {
      d: "M56 64C60 60 67 60 71 63M89 63C93 60 100 60 104 64",
      stroke: { color: "face-brow", width: 4, cap: "round" },
    },
    {
      d: "M64 99H96C95 113 65 113 64 99Z",
      fill: "face-mouth",
      stroke: { color: "face-mouth", width: 4, cap: "round", join: "round" },
    },
  ],
};

const ibuChest: ReadonlyArray<Path> = [];

const ibuCover: Drawing = {
  box: [18, 18, 124, 151],
  pivot: [80, 114],
  paths: [
    {
      d: "M80 18C40 18 24 46 26 84C27 112 22 130 18 146C40 176 120 176 142 146C138 130 133 112 134 84C136 46 120 18 80 18ZM80 42C104 42 113 60 113 80C113 102 98 118 80 118S47 102 47 80C47 60 56 42 80 42Z",
      fill: "pink",
    },
    {
      d: "M134 84C133 112 138 130 142 146C130 160 112 168 92 169C116 154 122 120 113 80Z",
      fill: "pink-shade",
    },
    { d: "M48 124C62 140 98 142 112 124", stroke: { color: "pink-shade", width: 4, cap: "round" } },
  ],
};

const kidChest: ReadonlyArray<Path> = [
  { d: "M60 134L80 148L100 134L92 128H68Z", fill: "uniform-collar" },
  { d: "M75 146H85L91 180L80 192L69 180Z", fill: "red" },
];

const kidCover: Drawing = {
  box: [30, 6, 121, 62],
  pivot: [80, 114],
  paths: [
    {
      d: "M38 68C36 34 56 22 80 22S124 34 122 68C112 52 96 50 80 52S48 54 38 68Z",
      fill: "hair-dark",
    },
    { d: "M34 46C36 20 58 10 80 10S124 20 126 46Z", fill: "red" },
    { d: "M30 46H150C152 54 142 57 132 56L30 54Z", fill: "red-shade" },
    {
      d: "M75 11C75 13.76 77.24 16 80 16C82.76 16 85 13.76 85 11C85 8.24 82.76 6 80 6C77.24 6 75 8.24 75 11Z",
      fill: "cream",
    },
  ],
};

const bapakChest: ReadonlyArray<Path> = [
  { d: "M62 134L80 154L98 134", stroke: { color: "cream", width: 6, join: "round" } },
  {
    d: "M38 168C38 171.31 40.69 174 44 174C47.31 174 50 171.31 50 168C50 164.69 47.31 162 44 162C40.69 162 38 164.69 38 168Z",
    fill: "yellow",
  },
  {
    d: "M58 184C58 187.31 60.69 190 64 190C67.31 190 70 187.31 70 184C70 180.69 67.31 178 64 178C60.69 178 58 180.69 58 184Z",
    fill: "yellow",
  },
  {
    d: "M90 184C90 187.31 92.69 190 96 190C99.31 190 102 187.31 102 184C102 180.69 99.31 178 96 178C92.69 178 90 180.69 90 184Z",
    fill: "yellow",
  },
  {
    d: "M112 168C112 171.31 114.69 174 118 174C121.31 174 124 171.31 124 168C124 164.69 121.31 162 118 162C114.69 162 112 164.69 112 168Z",
    fill: "yellow",
  },
];

const bapakCover: Drawing = {
  box: [35, 9, 90, 90],
  pivot: [80, 114],
  paths: [
    {
      d: "M36 74C35 58 38 48 42 44H118C122 48 125 58 124 74C120 62 116 56 112 54H48C44 56 40 62 36 74Z",
      fill: "hair-grey",
    },
    { d: "M38 50L46 14C68 8 92 8 114 14L122 50C96 42 64 42 38 50Z", fill: "peci" },
    { d: "M102 11L114 14L122 50C116 48 110 47 105 46Z", fill: "peci-light" },
    {
      d: "M58 96C64 88 74 88 80 93C86 88 96 88 102 96C94 99 86 99 80 97C74 99 66 99 58 96Z",
      fill: "hair-grey",
    },
  ],
};

function person(
  skin: ColorName,
  skinShade: ColorName,
  shirt: ColorName,
  chest: ReadonlyArray<Path>,
  cover: Drawing,
) {
  return {
    torso: {
      box: [14, 104, 132, 96],
      pivot: [80, 200],
      paths: [
        { d: "M14 200C14 150 40 130 80 130S146 150 146 200Z", fill: shirt },
        { d: "M104 134C132 142 146 162 146 200H112C116 176 114 152 104 134Z", fill: ["ink", 0.14] },
        { d: "M14 200C14 160 32 140 58 133C38 146 28 166 27 200Z", fill: ["paper", 0.22] },
        {
          d: "M79 104H81C88.18 104 94 109.82 94 117V127C94 134.18 88.18 140 81 140H79C71.82 140 66 134.18 66 127L66 117C66 109.82 71.82 104 79 104Z",
          fill: skinShade,
        },
        ...chest,
      ],
    },
    head: {
      box: [30, 30, 100, 88],
      pivot: [80, 114],
      paths: [
        {
          d: "M39 74C39 98.3 57.36 118 80 118C102.64 118 121 98.3 121 74C121 49.7 102.64 30 80 30C57.36 30 39 49.7 39 74Z",
          fill: skin,
        },
        {
          d: "M30 78C30 84.08 33.58 89 38 89C42.42 89 46 84.08 46 78C46 71.92 42.42 67 38 67C33.58 67 30 71.92 30 78Z",
          fill: skin,
        },
        {
          d: "M114 78C114 84.08 117.58 89 122 89C126.42 89 130 84.08 130 78C130 71.92 126.42 67 122 67C117.58 67 114 71.92 114 78Z",
          fill: skin,
        },
        { d: "M94 32C120 40 128 92 98 114C126 108 124 34 94 32Z", fill: skinShade },
        {
          d: "M44 92C44 94.76 47.58 97 52 97C56.42 97 60 94.76 60 92C60 89.24 56.42 87 52 87C47.58 87 44 89.24 44 92Z",
          fill: ["face-blush", 0.35],
        },
        {
          d: "M100 92C100 94.76 103.58 97 108 97C112.42 97 116 94.76 116 92C116 89.24 112.42 87 108 87C103.58 87 100 89.24 100 92Z",
          fill: ["face-blush", 0.35],
        },
      ],
    },
    cover,
    restLeft: {
      box: [-5, 159, 47, 62],
      pivot: [33, 164],
      paths: [
        {
          d: "M-5 215C-5 218.31 4.85 221 17 221C29.15 221 39 218.31 39 215C39 211.69 29.15 209 17 209C4.85 209 -5 211.69 -5 215Z",
          fill: ["wood-shadow", 0.32],
        },
        { d: "M21 203L29 209", stroke: { color: skinShade, width: 8.5, cap: "round" } },
        {
          d: "M0 194H22C26 199 27 206 25 212C23 216 19 217.5 16 216.5C13 218.5 9 218.5 6 216.5C2 217.5 -2 215.5 -3 211C-4 205 -3 199 0 194Z",
          fill: skin,
        },
        {
          d: "M4.5 210.5V215.5M11 211V216.5M17.5 210.5V215.5",
          stroke: { color: skinShade, width: 1.8, cap: "round" },
        },
        {
          d: "M22 160C8 168 -3 182 -4 197C3 202 18 202 25 197C25 187 30 178 41 171C38 162 30 157 22 160Z",
          fill: shirt,
        },
        {
          d: "M22 160C8 168 -3 182 -4 197C-1 199 2 200 5 200.4C6 184 14 170 29 159.6C26 159 24 159.3 22 160Z",
          fill: ["paper", 0.22],
        },
        { d: "M-3.6 192C4 197 17 197 25.4 192L25 197C18 202 3 202 -4 197Z", fill: ["ink", 0.18] },
        {
          d: "M25 196C25 187 30 178 41 171",
          stroke: { color: ["ink", 0.28], width: 2, cap: "round" },
        },
      ],
    },
    restRight: {
      box: [118, 159, 49, 62],
      pivot: [127, 164],
      paths: [
        {
          d: "M123 215C123 218.31 132.85 221 145 221C157.15 221 167 218.31 167 215C167 211.69 157.15 209 145 209C132.85 209 123 211.69 123 215Z",
          fill: ["wood-shadow", 0.32],
        },
        { d: "M139 203 131 209", stroke: { color: skinShade, width: 8.5, cap: "round" } },
        {
          d: "M160 194H138C134 199 133 206 135 212C137 216 141 217.5 144 216.5C147 218.5 151 218.5 154 216.5C158 217.5 162 215.5 163 211C164 205 163 199 160 194Z",
          fill: skin,
        },
        {
          d: "M155.5 210.5V215.5M149 211V216.5M142.5 210.5V215.5",
          stroke: { color: skinShade, width: 1.8, cap: "round" },
        },
        {
          d: "M138 160C152 168 163 182 164 197C157 202 142 202 135 197C135 187 130 178 119 171C122 162 130 157 138 160Z",
          fill: shirt,
        },
        {
          d: "M138 160C152 168 163 182 164 197C157 202 142 202 135 197C135 187 130 178 119 171C122 162 130 157 138 160Z",
          fill: ["ink", 0.14],
        },
        {
          d: "M163.6 192C156 197 143 197 134.6 192L135 197C142 202 157 202 164 197L163.6 192Z",
          fill: ["ink", 0.18],
        },
        {
          d: "M135 196C135 187 130 178 119 171",
          stroke: { color: ["ink", 0.28], width: 2, cap: "round" },
        },
      ],
    },
    payArm: {
      box: [117, 159, 79, 116],
      pivot: [150, 165],
      paths: [
        {
          d: "M124 268C124 271.87 140.12 275 160 275C179.88 275 196 271.87 196 268C196 264.13 179.88 261 160 261C140.12 261 124 264.13 124 268Z",
          fill: ["wood-shadow", 0.34],
        },
        {
          d: "M138 160C152 167 163 188 165 211C160 219 141 219 135 212C134 193 128 180 118 171C121 162 130 157 138 160Z",
          fill: shirt,
        },
        {
          d: "M138 160C152 167 163 188 165 211C160 219 141 219 135 212C134 193 128 180 118 171C121 162 130 157 138 160Z",
          fill: ["ink", 0.14],
        },
        {
          d: "M134.6 206C141 212 159 212 164.6 205L165 211C160 219 141 219 135 212Z",
          fill: ["ink", 0.18],
        },
        {
          d: "M135 211C134 193 128 180 118 171",
          stroke: { color: ["ink", 0.28], width: 2, cap: "round" },
        },
        {
          d: "M139 214H161C166 220 167 230 163 236C158 241 142 241 137 236C133 230 134 220 139 214Z",
          fill: skin,
        },
      ],
    },
    thumb: {
      box: [135, 217, 15, 25],
      pivot: [141, 223],
      paths: [
        { d: "M141 223L144.5 236", stroke: { color: skinShade, width: 11, cap: "round" } },
        { d: "M141 222.5L144 235", stroke: { color: skin, width: 9, cap: "round" } },
      ],
    },
    waveUpper: {
      box: [119, 159, 38, 41],
      pivot: [143, 192],
      paths: [
        {
          d: "M138 160C148 167 156 180 157 197C152 201 134 201 129 197C127 184 124 177 119 171C122 162 130 157 138 160Z",
          fill: shirt,
        },
        {
          d: "M138 160C148 167 156 180 157 197C152 201 134 201 129 197C127 184 124 177 119 171C122 162 130 157 138 160Z",
          fill: ["ink", 0.2],
        },
      ],
    },
    forearm: {
      box: [123, 111, 37, 89],
      pivot: [143, 192],
      paths: [
        { d: "M137 146H150V168H137Z", fill: skinShade },
        {
          d: "M135.5 134L133 121M141 131L140.5 115M147 131L148.5 116M152.5 134L156 122",
          stroke: { color: skin, width: 6.4, cap: "round" },
        },
        { d: "M135 146L127 139", stroke: { color: skin, width: 7, cap: "round" } },
        {
          d: "M133 134C133 129 155 129 155.5 135C157 147 152 156 144 156C136 156 132 147 133 134Z",
          fill: skin,
        },
        {
          d: "M138 143C142 147 147 147 151 143",
          stroke: { color: skinShade, width: 1.8, cap: "round" },
        },
        {
          d: "M129 195L132 163C138 160 148 160 154 163L156 195C151 201 134 201 129 195Z",
          fill: shirt,
        },
        {
          d: "M132 163C138 160 148 160 154 163L154.4 169C148 166 138 166 131.4 169Z",
          fill: ["ink", 0.18],
        },
        { d: "M129 193L132 163", stroke: { color: ["ink", 0.28], width: 2, cap: "round" } },
      ],
    },
  } satisfies Record<string, Drawing>;
}

// The right arm rests or pays or waves. The thumb goes over the note, and the forearm turns at the elbow.
export const regulars = {
  ibu: person("skin-ibu", "skin-ibu-shade", "blue", ibuChest, ibuCover),
  kid: person("skin-kid", "skin-kid-shade", "paper", kidChest, kidCover),
  bapak: person("skin-bapak", "skin-bapak-shade", "batik", bapakChest, bapakCover),
};
