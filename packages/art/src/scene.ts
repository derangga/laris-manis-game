import type { Drawing } from "./format";

// 612 wide. A narrow scene shows the middle of it.
export const backdrop: Drawing = {
  box: [0, 0, 612, 250],
  pivot: [0, 250],
  paths: [
    {
      d: "M0 0H612V250H0V0Z",
      fill: {
        kind: "linear",
        from: [0, 0],
        to: [0, 250],
        stops: [
          [0, "sky-top"],
          [1, "sky-low"],
        ],
      },
    },
    {
      d: "M246 66C246 56 260 54 264 60C268 48 290 48 292 60C304 56 312 66 304 72H252C248 72 246 70 246 66Z",
      fill: ["paper", 0.75],
    },
    {
      d: "M486 82C486 74 498 72 501 77C505 67 522 68 524 78C534 75 540 83 534 88H491C488 88 486 86 486 82Z",
      fill: ["paper", 0.75],
    },
    {
      d: "M0 158C70 118 140 128 200 150C270 108 350 116 420 146C490 116 560 122 612 146V250H0Z",
      fill: "hill-far",
    },
    {
      d: "M0 178C50 156 110 160 160 176C230 152 300 160 350 174C430 150 540 156 612 174V250H0Z",
      fill: "hill-near",
    },
    { d: "M204 148H292V200H204Z", fill: "house-a-wall" },
    { d: "M268 148H292V200H268Z", fill: "house-a-wall-shade" },
    { d: "M192 150L216 120H282L304 150Z", fill: "house-a-roof" },
    { d: "M282 120L304 150H272L262 120Z", fill: "house-a-roof-shade" },
    { d: "M216 162H236V200H216V162Z", fill: "house-a-door" },
    { d: "M244 162H262V178H244V162Z", fill: "house-a-window" },
    { d: "M392 156H470V200H392Z", fill: "house-b-wall" },
    { d: "M450 156H470V200H450Z", fill: "house-b-wall-shade" },
    { d: "M382 158L402 132H462L482 158Z", fill: "house-b-roof" },
    { d: "M462 132L482 158H454L446 132Z", fill: "house-b-roof-shade" },
    { d: "M404 168H422V183H404V168Z", fill: "house-b-window" },
    { d: "M430 166H446V200H430V166Z", fill: "house-b-door" },
    {
      d: "M472 204C476 172 474 140 484 108L491 110C484 142 486 172 484 204H472Z",
      fill: "palm-trunk",
    },
    {
      d: "M484 172C485 150 486 130 491 110L487 109C480 140 482 172 479 204H484V172Z",
      fill: "palm-trunk-shade",
    },
    { d: "M488 110C470 92 450 94 440 110C458 102 472 104 488 110Z", fill: "palm-leaf" },
    { d: "M488 110C504 90 526 92 536 108C518 101 504 104 488 110Z", fill: "palm-leaf" },
    { d: "M488 110C466 108 450 120 448 138C462 122 474 116 488 110Z", fill: "palm-leaf" },
    { d: "M488 110C510 108 526 120 528 138C514 122 502 116 488 110Z", fill: "palm-leaf-shade" },
    { d: "M488 110C480 90 486 76 500 70C494 86 494 98 488 110Z", fill: "palm-leaf-shade" },
    {
      d: "M479 114C479 116.76 481.24 119 484 119C486.76 119 489 116.76 489 114C489 111.24 486.76 109 484 109C481.24 109 479 111.24 479 114Z",
      fill: "coconut",
    },
    {
      d: "M488 116C488 118.76 490.24 121 493 121C495.76 121 498 118.76 498 116C498 113.24 495.76 111 493 111C490.24 111 488 113.24 488 116Z",
      fill: "coconut-shade",
    },
    {
      d: "M0 198H612V250H0Z",
      fill: {
        kind: "linear",
        from: [0, 198],
        to: [0, 250],
        stops: [
          [0, "ground-far"],
          [1, "ground-near"],
        ],
      },
    },
    {
      d: "M0 200C10 180 34 178 44 190C54 172 84 174 92 190C102 178 124 182 130 200ZM480 200C490 180 514 180 522 190C534 172 562 176 568 190C580 178 604 182 612 192V200Z",
      fill: "bush",
    },
    { d: "M300 190H370V195H300V190Z", fill: "cream" },
    { d: "M300 203H370V208H300V203Z", fill: "cream" },
    {
      d: "M306 184 311 178 316 184V214H306V184ZM326 184 331 178 336 184V214H326V184ZM346 184 351 178 356 184V214H346V184Z",
      fill: "cream",
    },
    {
      d: "M313 180 316 184V214H313V180ZM333 180 336 184V214H333V180ZM353 180 356 184V214H353V180Z",
      fill: "fence-shade",
    },
  ],
};

// Stretched to the width of the scene.
export const counter: Drawing = {
  box: [0, 0, 612, 150],
  pivot: [0, 150],
  paths: [
    {
      d: "M0 0H612V106H0V0Z",
      fill: {
        kind: "linear",
        from: [0, 0],
        to: [0, 106],
        stops: [
          [0, "wood-far"],
          [0.35, "wood-mid"],
          [1, "wood-near"],
        ],
      },
    },
    {
      d: "M118 0L56 100M212 0L184 100M306 0V100M400 0L428 100M494 0L556 100",
      stroke: { color: ["wood-seam", 0.7], width: 2 },
    },
    { d: "M0 0H612V4H0V0Z", fill: "wood-rim" },
    { d: "M0 98H612V108H0V98Z", fill: "wood-rim" },
    { d: "M0 108H612V150H0V108Z", fill: "wood-front" },
    { d: "M100 108H103V150H100V108Z", fill: "wood-front-seam" },
    { d: "M203 108H206V150H203V108Z", fill: "wood-front-seam" },
    { d: "M306 108H309V150H306V108Z", fill: "wood-front-seam" },
    { d: "M409 108H412V150H409V108Z", fill: "wood-front-seam" },
    { d: "M512 108H515V150H512V108Z", fill: "wood-front-seam" },
    {
      d: "M0 108H612V122H0V108Z",
      fill: {
        kind: "linear",
        from: [0, 108],
        to: [0, 122],
        stops: [
          [0, ["wood-shadow", 0.6]],
          [1, ["wood-shadow", 0]],
        ],
      },
    },
  ],
};

// A narrow scene shows the left of it.
export const awning: Drawing = {
  box: [0, 0, 612, 34],
  pivot: [0, 0],
  paths: [
    {
      d: "M0 0H51V20A25.5 14 0 0 1 0 20ZM102 0H153V20A25.5 14 0 0 1 102 20ZM204 0H255V20A25.5 14 0 0 1 204 20ZM306 0H357V20A25.5 14 0 0 1 306 20ZM408 0H459V20A25.5 14 0 0 1 408 20ZM510 0H561V20A25.5 14 0 0 1 510 20Z",
      fill: "red",
    },
    {
      d: "M51 0H102V20A25.5 14 0 0 1 51 20ZM153 0H204V20A25.5 14 0 0 1 153 20ZM255 0H306V20A25.5 14 0 0 1 255 20ZM357 0H408V20A25.5 14 0 0 1 357 20ZM459 0H510V20A25.5 14 0 0 1 459 20ZM561 0H612V20A25.5 14 0 0 1 561 20Z",
      fill: "cream",
    },
  ],
};

// 216 high on the small phone. The game stretches them down to the counter.
export const postLeft: Drawing = {
  box: [0, 0, 30, 216],
  pivot: [0, 0],
  paths: [
    {
      d: "M0 0H16V216H0Z",
      fill: {
        kind: "linear",
        from: [0, 0],
        to: [16, 0],
        stops: [
          [0, "shop-post-dark"],
          [1, "shop-post-light"],
        ],
      },
    },
    {
      d: "M16 0H30V216H16Z",
      fill: {
        kind: "linear",
        from: [16, 0],
        to: [30, 0],
        stops: [
          [0, ["shade-awning", 0.67]],
          [1, ["shade-awning", 0]],
        ],
      },
    },
  ],
};

export const postRight: Drawing = {
  box: [0, 0, 26, 216],
  pivot: [26, 0],
  paths: [
    {
      d: "M14 0H26V216H14Z",
      fill: {
        kind: "linear",
        from: [14, 0],
        to: [26, 0],
        stops: [
          [0, "shop-post-light"],
          [1, "shop-post-deep"],
        ],
      },
    },
    {
      d: "M0 0H14V216H0Z",
      fill: {
        kind: "linear",
        from: [14, 0],
        to: [0, 0],
        stops: [
          [0, ["shade-awning", 0.67]],
          [1, ["shade-awning", 0]],
        ],
      },
    },
  ],
};

// The shadow the awning throws, 30 from the top of the scene.
export const awningShade: Drawing = {
  box: [0, 0, 612, 30],
  pivot: [0, 0],
  paths: [
    {
      d: "M0 0H612V30H0Z",
      fill: {
        kind: "linear",
        from: [0, 0],
        to: [0, 30],
        stops: [
          [0, "shade-awning"],
          [1, ["shade-awning", 0]],
        ],
      },
    },
  ],
};

// The hanging sachets and their shadow. They sway around the top.
export const snacks: Drawing = {
  box: [-5, -5, 58, 155],
  pivot: [20, 0],
  paths: [
    {
      d: "M4 24H22V51H4ZM4 52H22V79H4ZM4 80H22V107H4ZM4 108H22V135H4ZM26 24H44V51H26ZM26 52H44V79H26ZM26 80H44V107H26Z",
      fill: "shade-hang",
      blur: 3,
    },
    { d: "M13 4V24M35 4V24", stroke: { color: "shade-hang", width: 3 }, blur: 3 },
    { d: "M9 0V20M31 0V20", fill: "ink", stroke: { color: "shop-string", width: 3 } },
    { d: "M0 20H18V47H0V20Z", fill: "pink" },
    { d: "M0 37C5 32 12 41 18 35V47H0V37Z", fill: "pink-deep" },
    { d: "M0 20H18V24H0V20Z", fill: "cream" },
    {
      d: "M3.5 31C3.5 32.99 5.96 34.6 9 34.6C12.04 34.6 14.5 32.99 14.5 31C14.5 29.01 12.04 27.4 9 27.4C5.96 27.4 3.5 29.01 3.5 31Z",
      fill: "cream",
    },
    { d: "M14 24H18V47H14V24Z", fill: ["ink", 0.12] },
    { d: "M0 48H18V75H0V48Z", fill: "pink" },
    { d: "M0 65C5 60 12 69 18 63V75H0V65Z", fill: "pink-deep" },
    { d: "M0 48H18V52H0V48Z", fill: "cream" },
    {
      d: "M3.5 59C3.5 60.99 5.96 62.6 9 62.6C12.04 62.6 14.5 60.99 14.5 59C14.5 57.01 12.04 55.4 9 55.4C5.96 55.4 3.5 57.01 3.5 59Z",
      fill: "cream",
    },
    { d: "M14 52H18V75H14V52Z", fill: ["ink", 0.12] },
    { d: "M0 76H18V103H0V76Z", fill: "pink" },
    { d: "M0 93C5 88 12 97 18 91V103H0V93Z", fill: "pink-deep" },
    { d: "M0 76H18V80H0V76Z", fill: "cream" },
    {
      d: "M3.5 87C3.5 88.99 5.96 90.6 9 90.6C12.04 90.6 14.5 88.99 14.5 87C14.5 85.01 12.04 83.4 9 83.4C5.96 83.4 3.5 85.01 3.5 87Z",
      fill: "cream",
    },
    { d: "M14 80H18V103H14V80Z", fill: ["ink", 0.12] },
    { d: "M0 104H18V131H0V104Z", fill: "pink" },
    { d: "M0 121C5 116 12 125 18 119V131H0V121Z", fill: "pink-deep" },
    { d: "M0 104H18V108H0V104Z", fill: "cream" },
    {
      d: "M3.5 115C3.5 116.99 5.96 118.6 9 118.6C12.04 118.6 14.5 116.99 14.5 115C14.5 113.01 12.04 111.4 9 111.4C5.96 111.4 3.5 113.01 3.5 115Z",
      fill: "cream",
    },
    { d: "M14 108H18V131H14V108Z", fill: ["ink", 0.12] },
    { d: "M22 20H40V47H22V20Z", fill: "palm-leaf" },
    { d: "M22 37C27 32 34 41 40 35V47H22V37Z", fill: "green-deep" },
    { d: "M22 20H40V24H22V20Z", fill: "cream" },
    {
      d: "M25.5 31C25.5 32.99 27.96 34.6 31 34.6C34.04 34.6 36.5 32.99 36.5 31C36.5 29.01 34.04 27.4 31 27.4C27.96 27.4 25.5 29.01 25.5 31Z",
      fill: "cream",
    },
    { d: "M36 24H40V47H36V24Z", fill: ["ink", 0.12] },
    { d: "M22 48H40V75H22V48Z", fill: "palm-leaf" },
    { d: "M22 65C27 60 34 69 40 63V75H22V65Z", fill: "green-deep" },
    { d: "M22 48H40V52H22V48Z", fill: "cream" },
    {
      d: "M25.5 59C25.5 60.99 27.96 62.6 31 62.6C34.04 62.6 36.5 60.99 36.5 59C36.5 57.01 34.04 55.4 31 55.4C27.96 55.4 25.5 57.01 25.5 59Z",
      fill: "cream",
    },
    { d: "M36 52H40V75H36V52Z", fill: ["ink", 0.12] },
    { d: "M22 76H40V103H22V76Z", fill: "palm-leaf" },
    { d: "M22 93C27 88 34 97 40 91V103H22V93Z", fill: "green-deep" },
    { d: "M22 76H40V80H22V76Z", fill: "cream" },
    {
      d: "M25.5 87C25.5 88.99 27.96 90.6 31 90.6C34.04 90.6 36.5 88.99 36.5 87C36.5 85.01 34.04 83.4 31 83.4C27.96 83.4 25.5 85.01 25.5 87Z",
      fill: "cream",
    },
    { d: "M36 80H40V103H36V80Z", fill: ["ink", 0.12] },
  ],
};
