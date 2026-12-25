import "./later-colors";
import type { Drawing } from "./format";

// In the mockup's 612 x 250 box. A narrow scene shows the middle of it.
export const minimarketRoom: Drawing = {
  box: [0, 0, 612, 250],
  pivot: [0, 250],
  paths: [
    { d: "M-150 -60H762V250H-150Z", fill: "mini-wall" },
    { d: "M-150 176H762V216H-150Z", fill: "mini-low" },
    { d: "M-150 176H762V180H-150Z", fill: "mini-low-shade" },
    { d: "M-150 214H762V250H-150Z", fill: "mini-floor" },
    { d: "M-176 214H-154L-211.84 232H-233.84Z", fill: "mini-floor-shade" },
    { d: "M-132 214H-110L-162.56 232H-184.56Z", fill: "mini-floor-shade" },
    { d: "M-88 214H-66L-113.28 232H-135.28Z", fill: "mini-floor-shade" },
    { d: "M-44 214H-22L-64 232H-86Z", fill: "mini-floor-shade" },
    { d: "M0 214H22L-14.719999999999999 232H-36.72Z", fill: "mini-floor-shade" },
    { d: "M44 214H66L34.56 232H12.560000000000002Z", fill: "mini-floor-shade" },
    { d: "M88 214H110L83.84 232H61.84Z", fill: "mini-floor-shade" },
    { d: "M132 214H154L133.12 232H111.12Z", fill: "mini-floor-shade" },
    { d: "M176 214H198L182.4 232H160.4Z", fill: "mini-floor-shade" },
    { d: "M220 214H242L231.68 232H209.68Z", fill: "mini-floor-shade" },
    { d: "M264 214H286L280.96 232H258.96Z", fill: "mini-floor-shade" },
    { d: "M308 214H330L330.24 232H308.24Z", fill: "mini-floor-shade" },
    { d: "M352 214H374L379.52 232H357.52Z", fill: "mini-floor-shade" },
    { d: "M396 214H418L428.8 232H406.8Z", fill: "mini-floor-shade" },
    { d: "M440 214H462L478.08 232H456.08Z", fill: "mini-floor-shade" },
    { d: "M484 214H506L527.36 232H505.36Z", fill: "mini-floor-shade" },
    { d: "M528 214H550L576.64 232H554.64Z", fill: "mini-floor-shade" },
    { d: "M572 214H594L625.92 232H603.92Z", fill: "mini-floor-shade" },
    { d: "M616 214H638L675.2 232H653.2Z", fill: "mini-floor-shade" },
    { d: "M660 214H682L724.48 232H702.48Z", fill: "mini-floor-shade" },
    { d: "M704 214H726L773.76 232H751.76Z", fill: "mini-floor-shade" },
    { d: "M748 214H770L823.04 232H801.04Z", fill: "mini-floor-shade" },
    { d: "M792 214H814L872.32 232H850.32Z", fill: "mini-floor-shade" },
    { d: "M836 214H858L921.6 232H899.6Z", fill: "mini-floor-shade" },
    {
      d: "M63 16H143A3 3 0 0 1 146 19V22A3 3 0 0 1 143 25H63A3 3 0 0 1 60 22V19A3 3 0 0 1 63 16Z",
      fill: "mini-shelf",
    },
    {
      d: "M66 21H140A2 2 0 0 1 142 23V24A2 2 0 0 1 140 26H66A2 2 0 0 1 64 24V23A2 2 0 0 1 66 21Z",
      fill: "lamp-on",
    },
    {
      d: "M74 -20V16M132 -20V16",
      stroke: { color: "mini-shelf-shade", width: 2, cap: "round", join: "round" },
    },
    {
      d: "M185 16H265A3 3 0 0 1 268 19V22A3 3 0 0 1 265 25H185A3 3 0 0 1 182 22V19A3 3 0 0 1 185 16Z",
      fill: "mini-shelf",
    },
    {
      d: "M188 21H262A2 2 0 0 1 264 23V24A2 2 0 0 1 262 26H188A2 2 0 0 1 186 24V23A2 2 0 0 1 188 21Z",
      fill: "lamp-on",
    },
    {
      d: "M196 -20V16M254 -20V16",
      stroke: { color: "mini-shelf-shade", width: 2, cap: "round", join: "round" },
    },
    {
      d: "M347 16H427A3 3 0 0 1 430 19V22A3 3 0 0 1 427 25H347A3 3 0 0 1 344 22V19A3 3 0 0 1 347 16Z",
      fill: "mini-shelf",
    },
    {
      d: "M350 21H424A2 2 0 0 1 426 23V24A2 2 0 0 1 424 26H350A2 2 0 0 1 348 24V23A2 2 0 0 1 350 21Z",
      fill: "lamp-on",
    },
    {
      d: "M358 -20V16M416 -20V16",
      stroke: { color: "mini-shelf-shade", width: 2, cap: "round", join: "round" },
    },
    {
      d: "M469 16H549A3 3 0 0 1 552 19V22A3 3 0 0 1 549 25H469A3 3 0 0 1 466 22V19A3 3 0 0 1 469 16Z",
      fill: "mini-shelf",
    },
    {
      d: "M472 21H546A2 2 0 0 1 548 23V24A2 2 0 0 1 546 26H472A2 2 0 0 1 470 24V23A2 2 0 0 1 472 21Z",
      fill: "lamp-on",
    },
    {
      d: "M480 -20V16M538 -20V16",
      stroke: { color: "mini-shelf-shade", width: 2, cap: "round", join: "round" },
    },
    {
      d: "M-59 16H21A3 3 0 0 1 24 19V22A3 3 0 0 1 21 25H-59A3 3 0 0 1 -62 22V19A3 3 0 0 1 -59 16Z",
      fill: "mini-shelf",
    },
    {
      d: "M-56 21H18A2 2 0 0 1 20 23V24A2 2 0 0 1 18 26H-56A2 2 0 0 1 -58 24V23A2 2 0 0 1 -56 21Z",
      fill: "lamp-on",
    },
    {
      d: "M-48 -20V16M10 -20V16",
      stroke: { color: "mini-shelf-shade", width: 2, cap: "round", join: "round" },
    },
    {
      d: "M591 16H671A3 3 0 0 1 674 19V22A3 3 0 0 1 671 25H591A3 3 0 0 1 588 22V19A3 3 0 0 1 591 16Z",
      fill: "mini-shelf",
    },
    {
      d: "M594 21H668A2 2 0 0 1 670 23V24A2 2 0 0 1 668 26H594A2 2 0 0 1 592 24V23A2 2 0 0 1 594 21Z",
      fill: "lamp-on",
    },
    {
      d: "M602 -20V16M660 -20V16",
      stroke: { color: "mini-shelf-shade", width: 2, cap: "round", join: "round" },
    },
    {
      d: "M-86 54H42A2 2 0 0 1 44 56V174A2 2 0 0 1 42 176H-86A2 2 0 0 1 -88 174V56A2 2 0 0 1 -86 54Z",
      fill: "mini-wall-shade",
    },
    {
      d: "M-78 71H-70A3 3 0 0 1 -67 74V85A3 3 0 0 1 -70 88H-78A3 3 0 0 1 -81 85V74A3 3 0 0 1 -78 71Z",
      fill: "mini-c",
    },
    { d: "M-81 71a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M-81 76H-67V82H-81Z", fill: "mini-strip" },
    {
      d: "M-58 71H-50A3 3 0 0 1 -47 74V85A3 3 0 0 1 -50 88H-58A3 3 0 0 1 -61 85V74A3 3 0 0 1 -58 71Z",
      fill: "mini-c",
    },
    { d: "M-61 71a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M-61 76H-47V82H-61Z", fill: "mini-strip" },
    { d: "M-43 88L-41 68H-27L-25 88Z", fill: "mini-b" },
    { d: "M-38.5 79a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    { d: "M-23 88L-21 68H-7L-5 88Z", fill: "mini-b" },
    { d: "M-18.5 79a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    {
      d: "M0 66H12A2 2 0 0 1 14 68V86A2 2 0 0 1 12 88H0A2 2 0 0 1 -2 86V68A2 2 0 0 1 0 66Z",
      fill: "mini-a",
    },
    { d: "M-2 74H14V81H-2Z", fill: "mini-shelf" },
    { d: "M10 66H14V88H10Z", fill: ["ink", 0.08] },
    {
      d: "M20 66H32A2 2 0 0 1 34 68V86A2 2 0 0 1 32 88H20A2 2 0 0 1 18 86V68A2 2 0 0 1 20 66Z",
      fill: "mini-a",
    },
    { d: "M18 74H34V81H18Z", fill: "mini-shelf" },
    { d: "M30 66H34V88H30Z", fill: ["ink", 0.08] },
    {
      d: "M-91 88H47A1 1 0 0 1 48 89V93A1 1 0 0 1 47 94H-91A1 1 0 0 1 -92 93V89A1 1 0 0 1 -91 88Z",
      fill: "mini-shelf",
    },
    { d: "M-92 93H48V98H-92Z", fill: "mini-strip" },
    { d: "M-92 97H48V99H-92Z", fill: "mini-shelf-shade" },
    {
      d: "M-83 93.5H-72A1 1 0 0 1 -71 94.5V96.5A1 1 0 0 1 -72 97.5H-83A1 1 0 0 1 -84 96.5V94.5A1 1 0 0 1 -83 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M-55 93.5H-44A1 1 0 0 1 -43 94.5V96.5A1 1 0 0 1 -44 97.5H-55A1 1 0 0 1 -56 96.5V94.5A1 1 0 0 1 -55 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M-27 93.5H-16A1 1 0 0 1 -15 94.5V96.5A1 1 0 0 1 -16 97.5H-27A1 1 0 0 1 -28 96.5V94.5A1 1 0 0 1 -27 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M1 93.5H12A1 1 0 0 1 13 94.5V96.5A1 1 0 0 1 12 97.5H1A1 1 0 0 1 0 96.5V94.5A1 1 0 0 1 1 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M29 93.5H40A1 1 0 0 1 41 94.5V96.5A1 1 0 0 1 40 97.5H29A1 1 0 0 1 28 96.5V94.5A1 1 0 0 1 29 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M-80 104H-68A2 2 0 0 1 -66 106V124A2 2 0 0 1 -68 126H-80A2 2 0 0 1 -82 124V106A2 2 0 0 1 -80 104Z",
      fill: "mini-b",
    },
    { d: "M-82 112H-66V119H-82Z", fill: "mini-shelf" },
    { d: "M-70 104H-66V126H-70Z", fill: ["ink", 0.08] },
    {
      d: "M-60 104H-48A2 2 0 0 1 -46 106V124A2 2 0 0 1 -48 126H-60A2 2 0 0 1 -62 124V106A2 2 0 0 1 -60 104Z",
      fill: "mini-b",
    },
    { d: "M-62 112H-46V119H-62Z", fill: "mini-shelf" },
    { d: "M-50 104H-46V126H-50Z", fill: ["ink", 0.08] },
    { d: "M-40 126V112C-40 108 -37 108 -37 102H-31C-31 108 -28 108 -28 112V126Z", fill: "mini-a" },
    { d: "M-40 115H-28V121H-40Z", fill: "mini-shelf" },
    { d: "M-20 126V112C-20 108 -17 108 -17 102H-11C-11 108 -8 108 -8 112V126Z", fill: "mini-a" },
    { d: "M-20 115H-8V121H-20Z", fill: "mini-shelf" },
    {
      d: "M2 109H10A3 3 0 0 1 13 112V123A3 3 0 0 1 10 126H2A3 3 0 0 1 -1 123V112A3 3 0 0 1 2 109Z",
      fill: "mini-f",
    },
    { d: "M-1 109a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M-1 114H13V120H-1Z", fill: "mini-strip" },
    {
      d: "M22 109H30A3 3 0 0 1 33 112V123A3 3 0 0 1 30 126H22A3 3 0 0 1 19 123V112A3 3 0 0 1 22 109Z",
      fill: "mini-f",
    },
    { d: "M19 109a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M19 114H33V120H19Z", fill: "mini-strip" },
    {
      d: "M-91 126H47A1 1 0 0 1 48 127V131A1 1 0 0 1 47 132H-91A1 1 0 0 1 -92 131V127A1 1 0 0 1 -91 126Z",
      fill: "mini-shelf",
    },
    { d: "M-92 131H48V136H-92Z", fill: "mini-strip" },
    { d: "M-92 135H48V137H-92Z", fill: "mini-shelf-shade" },
    {
      d: "M-83 131.5H-72A1 1 0 0 1 -71 132.5V134.5A1 1 0 0 1 -72 135.5H-83A1 1 0 0 1 -84 134.5V132.5A1 1 0 0 1 -83 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M-55 131.5H-44A1 1 0 0 1 -43 132.5V134.5A1 1 0 0 1 -44 135.5H-55A1 1 0 0 1 -56 134.5V132.5A1 1 0 0 1 -55 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M-27 131.5H-16A1 1 0 0 1 -15 132.5V134.5A1 1 0 0 1 -16 135.5H-27A1 1 0 0 1 -28 134.5V132.5A1 1 0 0 1 -27 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M1 131.5H12A1 1 0 0 1 13 132.5V134.5A1 1 0 0 1 12 135.5H1A1 1 0 0 1 0 134.5V132.5A1 1 0 0 1 1 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M29 131.5H40A1 1 0 0 1 41 132.5V134.5A1 1 0 0 1 40 135.5H29A1 1 0 0 1 28 134.5V132.5A1 1 0 0 1 29 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M-78 147H-70A3 3 0 0 1 -67 150V161A3 3 0 0 1 -70 164H-78A3 3 0 0 1 -81 161V150A3 3 0 0 1 -78 147Z",
      fill: "mini-a",
    },
    { d: "M-81 147a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M-81 152H-67V158H-81Z", fill: "mini-strip" },
    {
      d: "M-58 147H-50A3 3 0 0 1 -47 150V161A3 3 0 0 1 -50 164H-58A3 3 0 0 1 -61 161V150A3 3 0 0 1 -58 147Z",
      fill: "mini-a",
    },
    { d: "M-61 147a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M-61 152H-47V158H-61Z", fill: "mini-strip" },
    { d: "M-43 164L-41 144H-27L-25 164Z", fill: "mini-f" },
    { d: "M-38.5 155a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    { d: "M-23 164L-21 144H-7L-5 164Z", fill: "mini-f" },
    { d: "M-18.5 155a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    {
      d: "M0 142H12A2 2 0 0 1 14 144V162A2 2 0 0 1 12 164H0A2 2 0 0 1 -2 162V144A2 2 0 0 1 0 142Z",
      fill: "mini-e",
    },
    { d: "M-2 150H14V157H-2Z", fill: "mini-shelf" },
    { d: "M10 142H14V164H10Z", fill: ["ink", 0.08] },
    {
      d: "M20 142H32A2 2 0 0 1 34 144V162A2 2 0 0 1 32 164H20A2 2 0 0 1 18 162V144A2 2 0 0 1 20 142Z",
      fill: "mini-e",
    },
    { d: "M18 150H34V157H18Z", fill: "mini-shelf" },
    { d: "M30 142H34V164H30Z", fill: ["ink", 0.08] },
    {
      d: "M-91 164H47A1 1 0 0 1 48 165V169A1 1 0 0 1 47 170H-91A1 1 0 0 1 -92 169V165A1 1 0 0 1 -91 164Z",
      fill: "mini-shelf",
    },
    { d: "M-92 169H48V174H-92Z", fill: "mini-strip" },
    { d: "M-92 173H48V175H-92Z", fill: "mini-shelf-shade" },
    {
      d: "M-83 169.5H-72A1 1 0 0 1 -71 170.5V172.5A1 1 0 0 1 -72 173.5H-83A1 1 0 0 1 -84 172.5V170.5A1 1 0 0 1 -83 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M-55 169.5H-44A1 1 0 0 1 -43 170.5V172.5A1 1 0 0 1 -44 173.5H-55A1 1 0 0 1 -56 172.5V170.5A1 1 0 0 1 -55 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M-27 169.5H-16A1 1 0 0 1 -15 170.5V172.5A1 1 0 0 1 -16 173.5H-27A1 1 0 0 1 -28 172.5V170.5A1 1 0 0 1 -27 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M1 169.5H12A1 1 0 0 1 13 170.5V172.5A1 1 0 0 1 12 173.5H1A1 1 0 0 1 0 172.5V170.5A1 1 0 0 1 1 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M29 169.5H40A1 1 0 0 1 41 170.5V172.5A1 1 0 0 1 40 173.5H29A1 1 0 0 1 28 172.5V170.5A1 1 0 0 1 29 169.5Z",
      fill: "mini-shelf",
    },
    { d: "M-92 50H-87V188H-92Z", fill: "mini-shelf" },
    { d: "M43 50H48V188H43Z", fill: "mini-shelf-shade" },
    {
      d: "M-92 46H48A2 2 0 0 1 50 48V52A2 2 0 0 1 48 54H-92A2 2 0 0 1 -94 52V48A2 2 0 0 1 -92 46Z",
      fill: "mini-e",
    },
    {
      d: "M68 54H212A2 2 0 0 1 214 56V174A2 2 0 0 1 212 176H68A2 2 0 0 1 66 174V56A2 2 0 0 1 68 54Z",
      fill: "mini-wall-shade",
    },
    {
      d: "M76 71H84A3 3 0 0 1 87 74V85A3 3 0 0 1 84 88H76A3 3 0 0 1 73 85V74A3 3 0 0 1 76 71Z",
      fill: "mini-e",
    },
    { d: "M73 71a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M73 76H87V82H73Z", fill: "mini-strip" },
    {
      d: "M96 71H104A3 3 0 0 1 107 74V85A3 3 0 0 1 104 88H96A3 3 0 0 1 93 85V74A3 3 0 0 1 96 71Z",
      fill: "mini-e",
    },
    { d: "M93 71a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M93 76H107V82H93Z", fill: "mini-strip" },
    { d: "M111 88L113 68H127L129 88Z", fill: "mini-d" },
    { d: "M115.5 79a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    { d: "M131 88L133 68H147L149 88Z", fill: "mini-d" },
    { d: "M135.5 79a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    {
      d: "M154 66H166A2 2 0 0 1 168 68V86A2 2 0 0 1 166 88H154A2 2 0 0 1 152 86V68A2 2 0 0 1 154 66Z",
      fill: "mini-c",
    },
    { d: "M152 74H168V81H152Z", fill: "mini-shelf" },
    { d: "M164 66H168V88H164Z", fill: ["ink", 0.08] },
    {
      d: "M174 66H186A2 2 0 0 1 188 68V86A2 2 0 0 1 186 88H174A2 2 0 0 1 172 86V68A2 2 0 0 1 174 66Z",
      fill: "mini-c",
    },
    { d: "M172 74H188V81H172Z", fill: "mini-shelf" },
    { d: "M184 66H188V88H184Z", fill: ["ink", 0.08] },
    { d: "M194 88V74C194 70 197 70 197 64H203C203 70 206 70 206 74V88Z", fill: "mini-b" },
    { d: "M194 77H206V83H194Z", fill: "mini-shelf" },
    {
      d: "M63 88H217A1 1 0 0 1 218 89V93A1 1 0 0 1 217 94H63A1 1 0 0 1 62 93V89A1 1 0 0 1 63 88Z",
      fill: "mini-shelf",
    },
    { d: "M62 93H218V98H62Z", fill: "mini-strip" },
    { d: "M62 97H218V99H62Z", fill: "mini-shelf-shade" },
    {
      d: "M71 93.5H82A1 1 0 0 1 83 94.5V96.5A1 1 0 0 1 82 97.5H71A1 1 0 0 1 70 96.5V94.5A1 1 0 0 1 71 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M99 93.5H110A1 1 0 0 1 111 94.5V96.5A1 1 0 0 1 110 97.5H99A1 1 0 0 1 98 96.5V94.5A1 1 0 0 1 99 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M127 93.5H138A1 1 0 0 1 139 94.5V96.5A1 1 0 0 1 138 97.5H127A1 1 0 0 1 126 96.5V94.5A1 1 0 0 1 127 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M155 93.5H166A1 1 0 0 1 167 94.5V96.5A1 1 0 0 1 166 97.5H155A1 1 0 0 1 154 96.5V94.5A1 1 0 0 1 155 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M183 93.5H194A1 1 0 0 1 195 94.5V96.5A1 1 0 0 1 194 97.5H183A1 1 0 0 1 182 96.5V94.5A1 1 0 0 1 183 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M74 104H86A2 2 0 0 1 88 106V124A2 2 0 0 1 86 126H74A2 2 0 0 1 72 124V106A2 2 0 0 1 74 104Z",
      fill: "mini-d",
    },
    { d: "M72 112H88V119H72Z", fill: "mini-shelf" },
    { d: "M84 104H88V126H84Z", fill: ["ink", 0.08] },
    {
      d: "M94 104H106A2 2 0 0 1 108 106V124A2 2 0 0 1 106 126H94A2 2 0 0 1 92 124V106A2 2 0 0 1 94 104Z",
      fill: "mini-d",
    },
    { d: "M92 112H108V119H92Z", fill: "mini-shelf" },
    { d: "M104 104H108V126H104Z", fill: ["ink", 0.08] },
    { d: "M114 126V112C114 108 117 108 117 102H123C123 108 126 108 126 112V126Z", fill: "mini-c" },
    { d: "M114 115H126V121H114Z", fill: "mini-shelf" },
    { d: "M134 126V112C134 108 137 108 137 102H143C143 108 146 108 146 112V126Z", fill: "mini-c" },
    { d: "M134 115H146V121H134Z", fill: "mini-shelf" },
    {
      d: "M156 109H164A3 3 0 0 1 167 112V123A3 3 0 0 1 164 126H156A3 3 0 0 1 153 123V112A3 3 0 0 1 156 109Z",
      fill: "mini-b",
    },
    { d: "M153 109a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M153 114H167V120H153Z", fill: "mini-strip" },
    {
      d: "M176 109H184A3 3 0 0 1 187 112V123A3 3 0 0 1 184 126H176A3 3 0 0 1 173 123V112A3 3 0 0 1 176 109Z",
      fill: "mini-b",
    },
    { d: "M173 109a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M173 114H187V120H173Z", fill: "mini-strip" },
    { d: "M191 126L193 106H207L209 126Z", fill: "mini-a" },
    { d: "M195.5 117a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    {
      d: "M63 126H217A1 1 0 0 1 218 127V131A1 1 0 0 1 217 132H63A1 1 0 0 1 62 131V127A1 1 0 0 1 63 126Z",
      fill: "mini-shelf",
    },
    { d: "M62 131H218V136H62Z", fill: "mini-strip" },
    { d: "M62 135H218V137H62Z", fill: "mini-shelf-shade" },
    {
      d: "M71 131.5H82A1 1 0 0 1 83 132.5V134.5A1 1 0 0 1 82 135.5H71A1 1 0 0 1 70 134.5V132.5A1 1 0 0 1 71 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M99 131.5H110A1 1 0 0 1 111 132.5V134.5A1 1 0 0 1 110 135.5H99A1 1 0 0 1 98 134.5V132.5A1 1 0 0 1 99 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M127 131.5H138A1 1 0 0 1 139 132.5V134.5A1 1 0 0 1 138 135.5H127A1 1 0 0 1 126 134.5V132.5A1 1 0 0 1 127 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M155 131.5H166A1 1 0 0 1 167 132.5V134.5A1 1 0 0 1 166 135.5H155A1 1 0 0 1 154 134.5V132.5A1 1 0 0 1 155 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M183 131.5H194A1 1 0 0 1 195 132.5V134.5A1 1 0 0 1 194 135.5H183A1 1 0 0 1 182 134.5V132.5A1 1 0 0 1 183 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M76 147H84A3 3 0 0 1 87 150V161A3 3 0 0 1 84 164H76A3 3 0 0 1 73 161V150A3 3 0 0 1 76 147Z",
      fill: "mini-c",
    },
    { d: "M73 147a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M73 152H87V158H73Z", fill: "mini-strip" },
    {
      d: "M96 147H104A3 3 0 0 1 107 150V161A3 3 0 0 1 104 164H96A3 3 0 0 1 93 161V150A3 3 0 0 1 96 147Z",
      fill: "mini-c",
    },
    { d: "M93 147a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M93 152H107V158H93Z", fill: "mini-strip" },
    { d: "M111 164L113 144H127L129 164Z", fill: "mini-b" },
    { d: "M115.5 155a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    { d: "M131 164L133 144H147L149 164Z", fill: "mini-b" },
    { d: "M135.5 155a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    {
      d: "M154 142H166A2 2 0 0 1 168 144V162A2 2 0 0 1 166 164H154A2 2 0 0 1 152 162V144A2 2 0 0 1 154 142Z",
      fill: "mini-a",
    },
    { d: "M152 150H168V157H152Z", fill: "mini-shelf" },
    { d: "M164 142H168V164H164Z", fill: ["ink", 0.08] },
    {
      d: "M174 142H186A2 2 0 0 1 188 144V162A2 2 0 0 1 186 164H174A2 2 0 0 1 172 162V144A2 2 0 0 1 174 142Z",
      fill: "mini-a",
    },
    { d: "M172 150H188V157H172Z", fill: "mini-shelf" },
    { d: "M184 142H188V164H184Z", fill: ["ink", 0.08] },
    { d: "M194 164V150C194 146 197 146 197 140H203C203 146 206 146 206 150V164Z", fill: "mini-f" },
    { d: "M194 153H206V159H194Z", fill: "mini-shelf" },
    {
      d: "M63 164H217A1 1 0 0 1 218 165V169A1 1 0 0 1 217 170H63A1 1 0 0 1 62 169V165A1 1 0 0 1 63 164Z",
      fill: "mini-shelf",
    },
    { d: "M62 169H218V174H62Z", fill: "mini-strip" },
    { d: "M62 173H218V175H62Z", fill: "mini-shelf-shade" },
    {
      d: "M71 169.5H82A1 1 0 0 1 83 170.5V172.5A1 1 0 0 1 82 173.5H71A1 1 0 0 1 70 172.5V170.5A1 1 0 0 1 71 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M99 169.5H110A1 1 0 0 1 111 170.5V172.5A1 1 0 0 1 110 173.5H99A1 1 0 0 1 98 172.5V170.5A1 1 0 0 1 99 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M127 169.5H138A1 1 0 0 1 139 170.5V172.5A1 1 0 0 1 138 173.5H127A1 1 0 0 1 126 172.5V170.5A1 1 0 0 1 127 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M155 169.5H166A1 1 0 0 1 167 170.5V172.5A1 1 0 0 1 166 173.5H155A1 1 0 0 1 154 172.5V170.5A1 1 0 0 1 155 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M183 169.5H194A1 1 0 0 1 195 170.5V172.5A1 1 0 0 1 194 173.5H183A1 1 0 0 1 182 172.5V170.5A1 1 0 0 1 183 169.5Z",
      fill: "mini-shelf",
    },
    { d: "M62 50H67V188H62Z", fill: "mini-shelf" },
    { d: "M213 50H218V188H213Z", fill: "mini-shelf-shade" },
    {
      d: "M62 46H218A2 2 0 0 1 220 48V52A2 2 0 0 1 218 54H62A2 2 0 0 1 60 52V48A2 2 0 0 1 62 46Z",
      fill: "mini-e",
    },
    {
      d: "M402 46H486A4 4 0 0 1 490 50V184A4 4 0 0 1 486 188H402A4 4 0 0 1 398 184V50A4 4 0 0 1 402 46Z",
      fill: "mini-shelf",
    },
    {
      d: "M485 46H487A3 3 0 0 1 490 49V185A3 3 0 0 1 487 188H485A3 3 0 0 1 482 185V49A3 3 0 0 1 485 46Z",
      fill: "mini-shelf-shade",
    },
    {
      d: "M405 50H481A2 2 0 0 1 483 52V62A2 2 0 0 1 481 64H405A2 2 0 0 1 403 62V52A2 2 0 0 1 405 50Z",
      fill: "mini-b",
    },
    {
      d: "M406 68H440A2 2 0 0 1 442 70V172A2 2 0 0 1 440 174H406A2 2 0 0 1 404 172V70A2 2 0 0 1 406 68Z",
      fill: "mini-low",
    },
    {
      d: "M447 68H481A2 2 0 0 1 483 70V172A2 2 0 0 1 481 174H447A2 2 0 0 1 445 172V70A2 2 0 0 1 447 68Z",
      fill: "mini-low",
    },
    { d: "M405 100V86C405 82 408 82 408 76H414C414 82 417 82 417 86V100Z", fill: "mini-d" },
    { d: "M405 89H417V95H405Z", fill: "mini-shelf" },
    {
      d: "M417.6 100V86C417.6 82 420.6 82 420.6 76H426.6C426.6 82 429.6 82 429.6 86V100Z",
      fill: "mini-d",
    },
    { d: "M417.6 89H429.6V95H417.6Z", fill: "mini-shelf" },
    {
      d: "M430.2 100V86C430.2 82 433.2 82 433.2 76H439.2C439.2 82 442.2 82 442.2 86V100Z",
      fill: "mini-e",
    },
    { d: "M430.2 89H442.2V95H430.2Z", fill: "mini-shelf" },
    {
      d: "M445.8 100V86C445.8 82 448.8 82 448.8 76H454.8C454.8 82 457.8 82 457.8 86V100Z",
      fill: "mini-e",
    },
    { d: "M445.8 89H457.8V95H445.8Z", fill: "mini-shelf" },
    {
      d: "M458.4 100V86C458.4 82 461.4 82 461.4 76H467.4C467.4 82 470.4 82 470.4 86V100Z",
      fill: "mini-f",
    },
    { d: "M458.4 89H470.4V95H458.4Z", fill: "mini-shelf" },
    { d: "M471 100V86C471 82 474 82 474 76H480C480 82 483 82 483 86V100Z", fill: "mini-f" },
    { d: "M471 89H483V95H471Z", fill: "mini-shelf" },
    { d: "M404 100H483V102.5H404Z", fill: "mini-shelf-shade" },
    { d: "M405 134V120C405 116 408 116 408 110H414C414 116 417 116 417 120V134Z", fill: "mini-f" },
    { d: "M405 123H417V129H405Z", fill: "mini-shelf" },
    {
      d: "M417.6 134V120C417.6 116 420.6 116 420.6 110H426.6C426.6 116 429.6 116 429.6 120V134Z",
      fill: "mini-f",
    },
    { d: "M417.6 123H429.6V129H417.6Z", fill: "mini-shelf" },
    {
      d: "M430.2 134V120C430.2 116 433.2 116 433.2 110H439.2C439.2 116 442.2 116 442.2 120V134Z",
      fill: "mini-a",
    },
    { d: "M430.2 123H442.2V129H430.2Z", fill: "mini-shelf" },
    {
      d: "M445.8 134V120C445.8 116 448.8 116 448.8 110H454.8C454.8 116 457.8 116 457.8 120V134Z",
      fill: "mini-a",
    },
    { d: "M445.8 123H457.8V129H445.8Z", fill: "mini-shelf" },
    {
      d: "M458.4 134V120C458.4 116 461.4 116 461.4 110H467.4C467.4 116 470.4 116 470.4 120V134Z",
      fill: "mini-b",
    },
    { d: "M458.4 123H470.4V129H458.4Z", fill: "mini-shelf" },
    { d: "M471 134V120C471 116 474 116 474 110H480C480 116 483 116 483 120V134Z", fill: "mini-b" },
    { d: "M471 123H483V129H471Z", fill: "mini-shelf" },
    { d: "M404 134H483V136.5H404Z", fill: "mini-shelf-shade" },
    { d: "M405 168V154C405 150 408 150 408 144H414C414 150 417 150 417 154V168Z", fill: "mini-b" },
    { d: "M405 157H417V163H405Z", fill: "mini-shelf" },
    {
      d: "M417.6 168V154C417.6 150 420.6 150 420.6 144H426.6C426.6 150 429.6 150 429.6 154V168Z",
      fill: "mini-b",
    },
    { d: "M417.6 157H429.6V163H417.6Z", fill: "mini-shelf" },
    {
      d: "M430.2 168V154C430.2 150 433.2 150 433.2 144H439.2C439.2 150 442.2 150 442.2 154V168Z",
      fill: "mini-c",
    },
    { d: "M430.2 157H442.2V163H430.2Z", fill: "mini-shelf" },
    {
      d: "M445.8 168V154C445.8 150 448.8 150 448.8 144H454.8C454.8 150 457.8 150 457.8 154V168Z",
      fill: "mini-c",
    },
    { d: "M445.8 157H457.8V163H445.8Z", fill: "mini-shelf" },
    {
      d: "M458.4 168V154C458.4 150 461.4 150 461.4 144H467.4C467.4 150 470.4 150 470.4 154V168Z",
      fill: "mini-d",
    },
    { d: "M458.4 157H470.4V163H458.4Z", fill: "mini-shelf" },
    { d: "M471 168V154C471 150 474 150 474 144H480C480 150 483 150 483 154V168Z", fill: "mini-d" },
    { d: "M471 157H483V163H471Z", fill: "mini-shelf" },
    { d: "M404 168H483V170.5H404Z", fill: "mini-shelf-shade" },
    { d: "M440 68H443V174H440Z", fill: "mini-shelf" },
    {
      d: "M437 112V130M449 112V130",
      stroke: { color: "tray-shade", width: 3, cap: "round", join: "round" },
    },
    { d: "M408 72H420L408 110Z M449 72H461L449 110Z", fill: ["paper", 0.4] },
    {
      d: "M506 54H634A2 2 0 0 1 636 56V174A2 2 0 0 1 634 176H506A2 2 0 0 1 504 174V56A2 2 0 0 1 506 54Z",
      fill: "mini-wall-shade",
    },
    { d: "M512 88V74C512 70 515 70 515 64H521C521 70 524 70 524 74V88Z", fill: "mini-f" },
    { d: "M512 77H524V83H512Z", fill: "mini-shelf" },
    { d: "M532 88V74C532 70 535 70 535 64H541C541 70 544 70 544 74V88Z", fill: "mini-f" },
    { d: "M532 77H544V83H532Z", fill: "mini-shelf" },
    {
      d: "M554 71H562A3 3 0 0 1 565 74V85A3 3 0 0 1 562 88H554A3 3 0 0 1 551 85V74A3 3 0 0 1 554 71Z",
      fill: "mini-e",
    },
    { d: "M551 71a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M551 76H565V82H551Z", fill: "mini-strip" },
    {
      d: "M574 71H582A3 3 0 0 1 585 74V85A3 3 0 0 1 582 88H574A3 3 0 0 1 571 85V74A3 3 0 0 1 574 71Z",
      fill: "mini-e",
    },
    { d: "M571 71a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M571 76H585V82H571Z", fill: "mini-strip" },
    { d: "M589 88L591 68H605L607 88Z", fill: "mini-d" },
    { d: "M593.5 79a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    { d: "M609 88L611 68H625L627 88Z", fill: "mini-d" },
    { d: "M613.5 79a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    {
      d: "M501 88H639A1 1 0 0 1 640 89V93A1 1 0 0 1 639 94H501A1 1 0 0 1 500 93V89A1 1 0 0 1 501 88Z",
      fill: "mini-shelf",
    },
    { d: "M500 93H640V98H500Z", fill: "mini-strip" },
    { d: "M500 97H640V99H500Z", fill: "mini-shelf-shade" },
    {
      d: "M509 93.5H520A1 1 0 0 1 521 94.5V96.5A1 1 0 0 1 520 97.5H509A1 1 0 0 1 508 96.5V94.5A1 1 0 0 1 509 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M537 93.5H548A1 1 0 0 1 549 94.5V96.5A1 1 0 0 1 548 97.5H537A1 1 0 0 1 536 96.5V94.5A1 1 0 0 1 537 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M565 93.5H576A1 1 0 0 1 577 94.5V96.5A1 1 0 0 1 576 97.5H565A1 1 0 0 1 564 96.5V94.5A1 1 0 0 1 565 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M593 93.5H604A1 1 0 0 1 605 94.5V96.5A1 1 0 0 1 604 97.5H593A1 1 0 0 1 592 96.5V94.5A1 1 0 0 1 593 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M621 93.5H632A1 1 0 0 1 633 94.5V96.5A1 1 0 0 1 632 97.5H621A1 1 0 0 1 620 96.5V94.5A1 1 0 0 1 621 93.5Z",
      fill: "mini-shelf",
    },
    { d: "M509 126L511 106H525L527 126Z", fill: "mini-e" },
    { d: "M513.5 117a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    { d: "M529 126L531 106H545L547 126Z", fill: "mini-e" },
    { d: "M533.5 117a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    {
      d: "M552 104H564A2 2 0 0 1 566 106V124A2 2 0 0 1 564 126H552A2 2 0 0 1 550 124V106A2 2 0 0 1 552 104Z",
      fill: "mini-d",
    },
    { d: "M550 112H566V119H550Z", fill: "mini-shelf" },
    { d: "M562 104H566V126H562Z", fill: ["ink", 0.08] },
    {
      d: "M572 104H584A2 2 0 0 1 586 106V124A2 2 0 0 1 584 126H572A2 2 0 0 1 570 124V106A2 2 0 0 1 572 104Z",
      fill: "mini-d",
    },
    { d: "M570 112H586V119H570Z", fill: "mini-shelf" },
    { d: "M582 104H586V126H582Z", fill: ["ink", 0.08] },
    { d: "M592 126V112C592 108 595 108 595 102H601C601 108 604 108 604 112V126Z", fill: "mini-c" },
    { d: "M592 115H604V121H592Z", fill: "mini-shelf" },
    { d: "M612 126V112C612 108 615 108 615 102H621C621 108 624 108 624 112V126Z", fill: "mini-c" },
    { d: "M612 115H624V121H612Z", fill: "mini-shelf" },
    {
      d: "M501 126H639A1 1 0 0 1 640 127V131A1 1 0 0 1 639 132H501A1 1 0 0 1 500 131V127A1 1 0 0 1 501 126Z",
      fill: "mini-shelf",
    },
    { d: "M500 131H640V136H500Z", fill: "mini-strip" },
    { d: "M500 135H640V137H500Z", fill: "mini-shelf-shade" },
    {
      d: "M509 131.5H520A1 1 0 0 1 521 132.5V134.5A1 1 0 0 1 520 135.5H509A1 1 0 0 1 508 134.5V132.5A1 1 0 0 1 509 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M537 131.5H548A1 1 0 0 1 549 132.5V134.5A1 1 0 0 1 548 135.5H537A1 1 0 0 1 536 134.5V132.5A1 1 0 0 1 537 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M565 131.5H576A1 1 0 0 1 577 132.5V134.5A1 1 0 0 1 576 135.5H565A1 1 0 0 1 564 134.5V132.5A1 1 0 0 1 565 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M593 131.5H604A1 1 0 0 1 605 132.5V134.5A1 1 0 0 1 604 135.5H593A1 1 0 0 1 592 134.5V132.5A1 1 0 0 1 593 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M621 131.5H632A1 1 0 0 1 633 132.5V134.5A1 1 0 0 1 632 135.5H621A1 1 0 0 1 620 134.5V132.5A1 1 0 0 1 621 131.5Z",
      fill: "mini-shelf",
    },
    { d: "M512 164V150C512 146 515 146 515 140H521C521 146 524 146 524 150V164Z", fill: "mini-d" },
    { d: "M512 153H524V159H512Z", fill: "mini-shelf" },
    { d: "M532 164V150C532 146 535 146 535 140H541C541 146 544 146 544 150V164Z", fill: "mini-d" },
    { d: "M532 153H544V159H532Z", fill: "mini-shelf" },
    {
      d: "M554 147H562A3 3 0 0 1 565 150V161A3 3 0 0 1 562 164H554A3 3 0 0 1 551 161V150A3 3 0 0 1 554 147Z",
      fill: "mini-c",
    },
    { d: "M551 147a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M551 152H565V158H551Z", fill: "mini-strip" },
    {
      d: "M574 147H582A3 3 0 0 1 585 150V161A3 3 0 0 1 582 164H574A3 3 0 0 1 571 161V150A3 3 0 0 1 574 147Z",
      fill: "mini-c",
    },
    { d: "M571 147a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M571 152H585V158H571Z", fill: "mini-strip" },
    { d: "M589 164L591 144H605L607 164Z", fill: "mini-b" },
    { d: "M593.5 155a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    { d: "M609 164L611 144H625L627 164Z", fill: "mini-b" },
    { d: "M613.5 155a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    {
      d: "M501 164H639A1 1 0 0 1 640 165V169A1 1 0 0 1 639 170H501A1 1 0 0 1 500 169V165A1 1 0 0 1 501 164Z",
      fill: "mini-shelf",
    },
    { d: "M500 169H640V174H500Z", fill: "mini-strip" },
    { d: "M500 173H640V175H500Z", fill: "mini-shelf-shade" },
    {
      d: "M509 169.5H520A1 1 0 0 1 521 170.5V172.5A1 1 0 0 1 520 173.5H509A1 1 0 0 1 508 172.5V170.5A1 1 0 0 1 509 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M537 169.5H548A1 1 0 0 1 549 170.5V172.5A1 1 0 0 1 548 173.5H537A1 1 0 0 1 536 172.5V170.5A1 1 0 0 1 537 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M565 169.5H576A1 1 0 0 1 577 170.5V172.5A1 1 0 0 1 576 173.5H565A1 1 0 0 1 564 172.5V170.5A1 1 0 0 1 565 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M593 169.5H604A1 1 0 0 1 605 170.5V172.5A1 1 0 0 1 604 173.5H593A1 1 0 0 1 592 172.5V170.5A1 1 0 0 1 593 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M621 169.5H632A1 1 0 0 1 633 170.5V172.5A1 1 0 0 1 632 173.5H621A1 1 0 0 1 620 172.5V170.5A1 1 0 0 1 621 169.5Z",
      fill: "mini-shelf",
    },
    { d: "M500 50H505V188H500Z", fill: "mini-shelf" },
    { d: "M635 50H640V188H635Z", fill: "mini-shelf-shade" },
    {
      d: "M500 46H640A2 2 0 0 1 642 48V52A2 2 0 0 1 640 54H500A2 2 0 0 1 498 52V48A2 2 0 0 1 500 46Z",
      fill: "mini-e",
    },
    {
      d: "M656 54H764A2 2 0 0 1 766 56V174A2 2 0 0 1 764 176H656A2 2 0 0 1 654 174V56A2 2 0 0 1 656 54Z",
      fill: "mini-wall-shade",
    },
    {
      d: "M662 66H674A2 2 0 0 1 676 68V86A2 2 0 0 1 674 88H662A2 2 0 0 1 660 86V68A2 2 0 0 1 662 66Z",
      fill: "mini-c",
    },
    { d: "M660 74H676V81H660Z", fill: "mini-shelf" },
    { d: "M672 66H676V88H672Z", fill: ["ink", 0.08] },
    {
      d: "M682 66H694A2 2 0 0 1 696 68V86A2 2 0 0 1 694 88H682A2 2 0 0 1 680 86V68A2 2 0 0 1 682 66Z",
      fill: "mini-c",
    },
    { d: "M680 74H696V81H680Z", fill: "mini-shelf" },
    { d: "M692 66H696V88H692Z", fill: ["ink", 0.08] },
    { d: "M702 88V74C702 70 705 70 705 64H711C711 70 714 70 714 74V88Z", fill: "mini-b" },
    { d: "M702 77H714V83H702Z", fill: "mini-shelf" },
    { d: "M722 88V74C722 70 725 70 725 64H731C731 70 734 70 734 74V88Z", fill: "mini-b" },
    { d: "M722 77H734V83H722Z", fill: "mini-shelf" },
    {
      d: "M744 71H752A3 3 0 0 1 755 74V85A3 3 0 0 1 752 88H744A3 3 0 0 1 741 85V74A3 3 0 0 1 744 71Z",
      fill: "mini-a",
    },
    { d: "M741 71a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M741 76H755V82H741Z", fill: "mini-strip" },
    {
      d: "M651 88H769A1 1 0 0 1 770 89V93A1 1 0 0 1 769 94H651A1 1 0 0 1 650 93V89A1 1 0 0 1 651 88Z",
      fill: "mini-shelf",
    },
    { d: "M650 93H770V98H650Z", fill: "mini-strip" },
    { d: "M650 97H770V99H650Z", fill: "mini-shelf-shade" },
    {
      d: "M659 93.5H670A1 1 0 0 1 671 94.5V96.5A1 1 0 0 1 670 97.5H659A1 1 0 0 1 658 96.5V94.5A1 1 0 0 1 659 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M687 93.5H698A1 1 0 0 1 699 94.5V96.5A1 1 0 0 1 698 97.5H687A1 1 0 0 1 686 96.5V94.5A1 1 0 0 1 687 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M715 93.5H726A1 1 0 0 1 727 94.5V96.5A1 1 0 0 1 726 97.5H715A1 1 0 0 1 714 96.5V94.5A1 1 0 0 1 715 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M743 93.5H754A1 1 0 0 1 755 94.5V96.5A1 1 0 0 1 754 97.5H743A1 1 0 0 1 742 96.5V94.5A1 1 0 0 1 743 93.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M664 109H672A3 3 0 0 1 675 112V123A3 3 0 0 1 672 126H664A3 3 0 0 1 661 123V112A3 3 0 0 1 664 109Z",
      fill: "mini-b",
    },
    { d: "M661 109a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M661 114H675V120H661Z", fill: "mini-strip" },
    {
      d: "M684 109H692A3 3 0 0 1 695 112V123A3 3 0 0 1 692 126H684A3 3 0 0 1 681 123V112A3 3 0 0 1 684 109Z",
      fill: "mini-b",
    },
    { d: "M681 109a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M681 114H695V120H681Z", fill: "mini-strip" },
    { d: "M699 126L701 106H715L717 126Z", fill: "mini-a" },
    { d: "M703.5 117a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    { d: "M719 126L721 106H735L737 126Z", fill: "mini-a" },
    { d: "M723.5 117a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", fill: "mini-shelf" },
    {
      d: "M742 104H754A2 2 0 0 1 756 106V124A2 2 0 0 1 754 126H742A2 2 0 0 1 740 124V106A2 2 0 0 1 742 104Z",
      fill: "mini-f",
    },
    { d: "M740 112H756V119H740Z", fill: "mini-shelf" },
    { d: "M752 104H756V126H752Z", fill: ["ink", 0.08] },
    {
      d: "M651 126H769A1 1 0 0 1 770 127V131A1 1 0 0 1 769 132H651A1 1 0 0 1 650 131V127A1 1 0 0 1 651 126Z",
      fill: "mini-shelf",
    },
    { d: "M650 131H770V136H650Z", fill: "mini-strip" },
    { d: "M650 135H770V137H650Z", fill: "mini-shelf-shade" },
    {
      d: "M659 131.5H670A1 1 0 0 1 671 132.5V134.5A1 1 0 0 1 670 135.5H659A1 1 0 0 1 658 134.5V132.5A1 1 0 0 1 659 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M687 131.5H698A1 1 0 0 1 699 132.5V134.5A1 1 0 0 1 698 135.5H687A1 1 0 0 1 686 134.5V132.5A1 1 0 0 1 687 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M715 131.5H726A1 1 0 0 1 727 132.5V134.5A1 1 0 0 1 726 135.5H715A1 1 0 0 1 714 134.5V132.5A1 1 0 0 1 715 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M743 131.5H754A1 1 0 0 1 755 132.5V134.5A1 1 0 0 1 754 135.5H743A1 1 0 0 1 742 134.5V132.5A1 1 0 0 1 743 131.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M662 142H674A2 2 0 0 1 676 144V162A2 2 0 0 1 674 164H662A2 2 0 0 1 660 162V144A2 2 0 0 1 662 142Z",
      fill: "mini-a",
    },
    { d: "M660 150H676V157H660Z", fill: "mini-shelf" },
    { d: "M672 142H676V164H672Z", fill: ["ink", 0.08] },
    {
      d: "M682 142H694A2 2 0 0 1 696 144V162A2 2 0 0 1 694 164H682A2 2 0 0 1 680 162V144A2 2 0 0 1 682 142Z",
      fill: "mini-a",
    },
    { d: "M680 150H696V157H680Z", fill: "mini-shelf" },
    { d: "M692 142H696V164H692Z", fill: ["ink", 0.08] },
    { d: "M702 164V150C702 146 705 146 705 140H711C711 146 714 146 714 150V164Z", fill: "mini-f" },
    { d: "M702 153H714V159H702Z", fill: "mini-shelf" },
    { d: "M722 164V150C722 146 725 146 725 140H731C731 146 734 146 734 150V164Z", fill: "mini-f" },
    { d: "M722 153H734V159H722Z", fill: "mini-shelf" },
    {
      d: "M744 147H752A3 3 0 0 1 755 150V161A3 3 0 0 1 752 164H744A3 3 0 0 1 741 161V150A3 3 0 0 1 744 147Z",
      fill: "mini-e",
    },
    { d: "M741 147a7 2.4 0 1 0 14 0a7 2.4 0 1 0 -14 0Z", fill: "mini-shelf-shade" },
    { d: "M741 152H755V158H741Z", fill: "mini-strip" },
    {
      d: "M651 164H769A1 1 0 0 1 770 165V169A1 1 0 0 1 769 170H651A1 1 0 0 1 650 169V165A1 1 0 0 1 651 164Z",
      fill: "mini-shelf",
    },
    { d: "M650 169H770V174H650Z", fill: "mini-strip" },
    { d: "M650 173H770V175H650Z", fill: "mini-shelf-shade" },
    {
      d: "M659 169.5H670A1 1 0 0 1 671 170.5V172.5A1 1 0 0 1 670 173.5H659A1 1 0 0 1 658 172.5V170.5A1 1 0 0 1 659 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M687 169.5H698A1 1 0 0 1 699 170.5V172.5A1 1 0 0 1 698 173.5H687A1 1 0 0 1 686 172.5V170.5A1 1 0 0 1 687 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M715 169.5H726A1 1 0 0 1 727 170.5V172.5A1 1 0 0 1 726 173.5H715A1 1 0 0 1 714 172.5V170.5A1 1 0 0 1 715 169.5Z",
      fill: "mini-shelf",
    },
    {
      d: "M743 169.5H754A1 1 0 0 1 755 170.5V172.5A1 1 0 0 1 754 173.5H743A1 1 0 0 1 742 172.5V170.5A1 1 0 0 1 743 169.5Z",
      fill: "mini-shelf",
    },
    { d: "M650 50H655V188H650Z", fill: "mini-shelf" },
    { d: "M765 50H770V188H765Z", fill: "mini-shelf-shade" },
    {
      d: "M650 46H770A2 2 0 0 1 772 48V52A2 2 0 0 1 770 54H650A2 2 0 0 1 648 52V48A2 2 0 0 1 650 46Z",
      fill: "mini-e",
    },
  ],
};

// By day the three go on the room in this order. Seen through the glass, so under the town.
export const minimarketSky: Drawing = {
  box: [0, 0, 612, 250],
  pivot: [0, 250],
  paths: [
    {
      d: "M240 44H372V186H240Z",
      fill: {
        kind: "linear",
        from: [240, 44],
        to: [240, 186],
        stops: [
          [0, "sky-top"],
          [1, "sky-low"],
        ],
      },
    },
    {
      d: "M262 72C262 64 274 62 277 67C280 58 298 58 300 68C309 65 314 73 308 78H266C264 78 262 76 262 72Z",
      fill: ["paper", 0.75],
    },
  ],
};

// The street alone, so that the closed shop can darken it.
export const minimarketTown: Drawing = {
  box: [0, 0, 612, 250],
  pivot: [0, 250],
  paths: [
    { d: "M236 122C262 104 300 108 326 118C346 108 364 110 380 116V170H236Z", fill: "hill-far" },
    { d: "M246 100H276V152H246Z", fill: "town-b" },
    { d: "M269 100H276V152H269Z", fill: "town-b-shade" },
    { d: "M242 96H280V101H242Z", fill: "house-b-roof" },
    {
      d: "M252 108H257A1 1 0 0 1 258 109V115A1 1 0 0 1 257 116H252A1 1 0 0 1 251 115V109A1 1 0 0 1 252 108Z",
      fill: "town-window",
    },
    {
      d: "M263 108H267A1 1 0 0 1 268 109V115A1 1 0 0 1 267 116H263A1 1 0 0 1 262 115V109A1 1 0 0 1 263 108Z",
      fill: "town-window",
    },
    {
      d: "M252 121H257A1 1 0 0 1 258 122V128A1 1 0 0 1 257 129H252A1 1 0 0 1 251 128V122A1 1 0 0 1 252 121Z",
      fill: "town-window",
    },
    {
      d: "M263 121H267A1 1 0 0 1 268 122V128A1 1 0 0 1 267 129H263A1 1 0 0 1 262 128V122A1 1 0 0 1 263 121Z",
      fill: "town-window",
    },
    {
      d: "M252 134H257A1 1 0 0 1 258 135V141A1 1 0 0 1 257 142H252A1 1 0 0 1 251 141V135A1 1 0 0 1 252 134Z",
      fill: "town-window",
    },
    {
      d: "M263 134H267A1 1 0 0 1 268 135V141A1 1 0 0 1 267 142H263A1 1 0 0 1 262 141V135A1 1 0 0 1 263 134Z",
      fill: "town-window",
    },
    { d: "M332 108H366V152H332Z", fill: "town-c" },
    { d: "M358 108H366V152H358Z", fill: "town-c-shade" },
    { d: "M328 109L349 95L370 109Z", fill: "house-a-roof" },
    {
      d: "M339 117H345A1 1 0 0 1 346 118V125A1 1 0 0 1 345 126H339A1 1 0 0 1 338 125V118A1 1 0 0 1 339 117Z",
      fill: "town-window",
    },
    {
      d: "M339 131H345A1 1 0 0 1 346 132V139A1 1 0 0 1 345 140H339A1 1 0 0 1 338 139V132A1 1 0 0 1 339 131Z",
      fill: "town-window",
    },
    { d: "M236 146C270 138 340 138 380 146V170H236Z", fill: "plaza" },
    { d: "M236 156H380V170H236Z", fill: "ground-far" },
    {
      d: "M240 163L249.04 163M258.02 163L267.06 163M276.04 163L285.01 163M294.05 163L303.03 163M312.01 163L321.05 163M330.02 163L339 163M348.04 163L357.02 163M366.06 163L372 163",
      stroke: { color: "paper", width: 2.4, cap: "round", join: "round" },
    },
    { d: "M302 140H306V156H302Z", fill: "palm-trunk" },
    { d: "M293 132a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z", fill: "bush" },
    { d: "M303 137a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", fill: "field" },
  ],
};

// The doors, and the pavement just behind them.
export const minimarketDoor: Drawing = {
  box: [0, 0, 612, 250],
  pivot: [0, 250],
  paths: [
    { d: "M240 170H372V190H240Z", fill: "plaza" },
    {
      d: "M234 34H378A4 4 0 0 1 382 38V186A4 4 0 0 1 378 190H234A4 4 0 0 1 230 186V38A4 4 0 0 1 234 34ZM240 44V186H372V44Z",
      fill: "mini-shelf",
    },
    { d: "M302 44H310V186H302Z", fill: "mini-shelf" },
    { d: "M305 44H307V186H305Z", fill: "mini-shelf-shade" },
    {
      d: "M296 112V136M316 112V136",
      stroke: { color: "tray-shade", width: 4, cap: "round", join: "round" },
    },
    { d: "M246 50H262L246 100ZM314 50H330L314 100Z", fill: ["paper", 0.35] },
    { d: "M240 150H302V155H240Z", fill: ["purple", 0.55] },
    { d: "M310 150H372V155H310Z", fill: ["purple", 0.55] },
    {
      d: "M228 184H384A2 2 0 0 1 386 186V189A2 2 0 0 1 384 191H228A2 2 0 0 1 226 189V186A2 2 0 0 1 228 184Z",
      fill: "mini-shelf-shade",
    },
  ],
};

// Part of minimarketDoorEvening already: the sun stands behind the town, so nothing draws it by itself there.
export const minimarketSun: Drawing = {
  box: [0, 0, 612, 250],
  pivot: [0, 250],
  paths: [
    { d: "M297 104a15 15 0 1 0 30 0a15 15 0 1 0 -30 0Z", fill: "smile" },
    { d: "M290 104a22 22 0 1 0 44 0a22 22 0 1 0 -44 0Z", fill: ["smile", 0.3] },
  ],
};

// The mockup's sepia and brightness filter on the street, as tints over each color.
export const minimarketDoorEvening: Drawing = {
  box: [0, 0, 612, 250],
  pivot: [0, 250],
  paths: [
    {
      d: "M240 44H372V186H240Z",
      fill: {
        kind: "linear",
        from: [240, 44],
        to: [240, 186],
        stops: [
          [0, "sunset-top"],
          [0.72, "sunset-low"],
        ],
      },
    },
    {
      d: "M262 72C262 64 274 62 277 67C280 58 298 58 300 68C309 65 314 73 308 78H266C264 78 262 76 262 72Z",
      fill: ["paper", 0.75],
    },
    ...minimarketSun.paths,
    { d: "M236 122C262 104 300 108 326 118C346 108 364 110 380 116V170H236Z", fill: "hill-far" },
    { d: "M236 122C262 104 300 108 326 118C346 108 364 110 380 116V170H236Z", fill: ["ink", 0.2] },
    {
      d: "M236 122C262 104 300 108 326 118C346 108 364 110 380 116V170H236Z",
      fill: ["sunset-low", 0.34],
    },
    { d: "M246 100H276V152H246Z", fill: "town-b" },
    { d: "M246 100H276V152H246Z", fill: ["sunset-low", 0.4] },
    { d: "M246 100H276V152H246Z", fill: ["ink", 0.1] },
    { d: "M269 100H276V152H269Z", fill: "town-b-shade" },
    { d: "M269 100H276V152H269Z", fill: ["ink", 0.22] },
    { d: "M269 100H276V152H269Z", fill: ["sunset-low", 0.34] },
    { d: "M242 96H280V101H242Z", fill: "house-b-roof" },
    { d: "M242 96H280V101H242Z", fill: ["sunset-low", 0.34] },
    { d: "M242 96H280V101H242Z", fill: ["choco", 0.26] },
    {
      d: "M252 108H257A1 1 0 0 1 258 109V115A1 1 0 0 1 257 116H252A1 1 0 0 1 251 115V109A1 1 0 0 1 252 108Z",
      fill: "town-window",
    },
    {
      d: "M252 108H257A1 1 0 0 1 258 109V115A1 1 0 0 1 257 116H252A1 1 0 0 1 251 115V109A1 1 0 0 1 252 108Z",
      fill: ["ink", 0.22],
    },
    {
      d: "M252 108H257A1 1 0 0 1 258 109V115A1 1 0 0 1 257 116H252A1 1 0 0 1 251 115V109A1 1 0 0 1 252 108Z",
      fill: ["sunset-low", 0.3],
    },
    {
      d: "M263 108H267A1 1 0 0 1 268 109V115A1 1 0 0 1 267 116H263A1 1 0 0 1 262 115V109A1 1 0 0 1 263 108Z",
      fill: "town-window",
    },
    {
      d: "M263 108H267A1 1 0 0 1 268 109V115A1 1 0 0 1 267 116H263A1 1 0 0 1 262 115V109A1 1 0 0 1 263 108Z",
      fill: ["ink", 0.22],
    },
    {
      d: "M263 108H267A1 1 0 0 1 268 109V115A1 1 0 0 1 267 116H263A1 1 0 0 1 262 115V109A1 1 0 0 1 263 108Z",
      fill: ["sunset-low", 0.3],
    },
    {
      d: "M252 121H257A1 1 0 0 1 258 122V128A1 1 0 0 1 257 129H252A1 1 0 0 1 251 128V122A1 1 0 0 1 252 121Z",
      fill: "town-window",
    },
    {
      d: "M252 121H257A1 1 0 0 1 258 122V128A1 1 0 0 1 257 129H252A1 1 0 0 1 251 128V122A1 1 0 0 1 252 121Z",
      fill: ["ink", 0.22],
    },
    {
      d: "M252 121H257A1 1 0 0 1 258 122V128A1 1 0 0 1 257 129H252A1 1 0 0 1 251 128V122A1 1 0 0 1 252 121Z",
      fill: ["sunset-low", 0.3],
    },
    {
      d: "M263 121H267A1 1 0 0 1 268 122V128A1 1 0 0 1 267 129H263A1 1 0 0 1 262 128V122A1 1 0 0 1 263 121Z",
      fill: "town-window",
    },
    {
      d: "M263 121H267A1 1 0 0 1 268 122V128A1 1 0 0 1 267 129H263A1 1 0 0 1 262 128V122A1 1 0 0 1 263 121Z",
      fill: ["ink", 0.22],
    },
    {
      d: "M263 121H267A1 1 0 0 1 268 122V128A1 1 0 0 1 267 129H263A1 1 0 0 1 262 128V122A1 1 0 0 1 263 121Z",
      fill: ["sunset-low", 0.3],
    },
    {
      d: "M252 134H257A1 1 0 0 1 258 135V141A1 1 0 0 1 257 142H252A1 1 0 0 1 251 141V135A1 1 0 0 1 252 134Z",
      fill: "town-window",
    },
    {
      d: "M252 134H257A1 1 0 0 1 258 135V141A1 1 0 0 1 257 142H252A1 1 0 0 1 251 141V135A1 1 0 0 1 252 134Z",
      fill: ["ink", 0.22],
    },
    {
      d: "M252 134H257A1 1 0 0 1 258 135V141A1 1 0 0 1 257 142H252A1 1 0 0 1 251 141V135A1 1 0 0 1 252 134Z",
      fill: ["sunset-low", 0.3],
    },
    {
      d: "M263 134H267A1 1 0 0 1 268 135V141A1 1 0 0 1 267 142H263A1 1 0 0 1 262 141V135A1 1 0 0 1 263 134Z",
      fill: "town-window",
    },
    {
      d: "M263 134H267A1 1 0 0 1 268 135V141A1 1 0 0 1 267 142H263A1 1 0 0 1 262 141V135A1 1 0 0 1 263 134Z",
      fill: ["ink", 0.22],
    },
    {
      d: "M263 134H267A1 1 0 0 1 268 135V141A1 1 0 0 1 267 142H263A1 1 0 0 1 262 141V135A1 1 0 0 1 263 134Z",
      fill: ["sunset-low", 0.3],
    },
    { d: "M332 108H366V152H332Z", fill: "town-c" },
    { d: "M332 108H366V152H332Z", fill: ["choco", 0.18] },
    { d: "M332 108H366V152H332Z", fill: ["sunset-low", 0.24] },
    { d: "M358 108H366V152H358Z", fill: "town-c-shade" },
    { d: "M358 108H366V152H358Z", fill: ["sunset-low", 0.26] },
    { d: "M358 108H366V152H358Z", fill: ["choco", 0.18] },
    { d: "M328 109L349 95L370 109Z", fill: "house-a-roof" },
    { d: "M328 109L349 95L370 109Z", fill: ["choco", 0.3] },
    { d: "M328 109L349 95L370 109Z", fill: ["sunset-low", 0.24] },
    {
      d: "M339 117H345A1 1 0 0 1 346 118V125A1 1 0 0 1 345 126H339A1 1 0 0 1 338 125V118A1 1 0 0 1 339 117Z",
      fill: "town-window",
    },
    {
      d: "M339 117H345A1 1 0 0 1 346 118V125A1 1 0 0 1 345 126H339A1 1 0 0 1 338 125V118A1 1 0 0 1 339 117Z",
      fill: ["ink", 0.22],
    },
    {
      d: "M339 117H345A1 1 0 0 1 346 118V125A1 1 0 0 1 345 126H339A1 1 0 0 1 338 125V118A1 1 0 0 1 339 117Z",
      fill: ["sunset-low", 0.3],
    },
    {
      d: "M339 131H345A1 1 0 0 1 346 132V139A1 1 0 0 1 345 140H339A1 1 0 0 1 338 139V132A1 1 0 0 1 339 131Z",
      fill: "town-window",
    },
    {
      d: "M339 131H345A1 1 0 0 1 346 132V139A1 1 0 0 1 345 140H339A1 1 0 0 1 338 139V132A1 1 0 0 1 339 131Z",
      fill: ["ink", 0.22],
    },
    {
      d: "M339 131H345A1 1 0 0 1 346 132V139A1 1 0 0 1 345 140H339A1 1 0 0 1 338 139V132A1 1 0 0 1 339 131Z",
      fill: ["sunset-low", 0.3],
    },
    { d: "M236 146C270 138 340 138 380 146V170H236Z", fill: "plaza" },
    { d: "M236 146C270 138 340 138 380 146V170H236Z", fill: ["sunset-low", 0.2] },
    { d: "M236 146C270 138 340 138 380 146V170H236Z", fill: ["choco", 0.16] },
    { d: "M236 156H380V170H236Z", fill: "ground-far" },
    { d: "M236 156H380V170H236Z", fill: ["sunset-low", 0.36] },
    { d: "M236 156H380V170H236Z", fill: ["choco", 0.14] },
    {
      d: "M240 163L249.04 163M258.02 163L267.06 163M276.04 163L285.01 163M294.05 163L303.03 163M312.01 163L321.05 163M330.02 163L339 163M348.04 163L357.02 163M366.06 163L372 163",
      stroke: { color: "paper", width: 2.4, cap: "round", join: "round" },
    },
    {
      d: "M240 163L249.04 163M258.02 163L267.06 163M276.04 163L285.01 163M294.05 163L303.03 163M312.01 163L321.05 163M330.02 163L339 163M348.04 163L357.02 163M366.06 163L372 163",
      stroke: { color: ["sunset-low", 0.12], width: 2.4, cap: "round", join: "round" },
    },
    {
      d: "M240 163L249.04 163M258.02 163L267.06 163M276.04 163L285.01 163M294.05 163L303.03 163M312.01 163L321.05 163M330.02 163L339 163M348.04 163L357.02 163M366.06 163L372 163",
      stroke: { color: ["ink", 0.16], width: 2.4, cap: "round", join: "round" },
    },
    { d: "M302 140H306V156H302Z", fill: "palm-trunk" },
    { d: "M302 140H306V156H302Z", fill: ["choco", 0.06] },
    { d: "M302 140H306V156H302Z", fill: ["ink", 0.08] },
    { d: "M293 132a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z", fill: "bush" },
    { d: "M293 132a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z", fill: ["sunset-top", 0.08] },
    { d: "M293 132a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z", fill: ["choco", 0.18] },
    { d: "M303 137a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", fill: "field" },
    { d: "M303 137a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", fill: ["sunset-low", 0.12] },
    { d: "M303 137a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", fill: ["choco", 0.2] },
    { d: "M240 170H372V190H240Z", fill: "plaza" },
    {
      d: "M234 34H378A4 4 0 0 1 382 38V186A4 4 0 0 1 378 190H234A4 4 0 0 1 230 186V38A4 4 0 0 1 234 34ZM240 44V186H372V44Z",
      fill: "mini-shelf",
    },
    { d: "M302 44H310V186H302Z", fill: "mini-shelf" },
    { d: "M305 44H307V186H305Z", fill: "mini-shelf-shade" },
    {
      d: "M296 112V136M316 112V136",
      stroke: { color: "tray-shade", width: 4, cap: "round", join: "round" },
    },
    { d: "M246 50H262L246 100ZM314 50H330L314 100Z", fill: ["paper", 0.35] },
    { d: "M240 150H302V155H240Z", fill: ["purple", 0.55] },
    { d: "M310 150H372V155H310Z", fill: ["purple", 0.55] },
    {
      d: "M228 184H384A2 2 0 0 1 386 186V189A2 2 0 0 1 384 191H228A2 2 0 0 1 226 189V186A2 2 0 0 1 228 184Z",
      fill: "mini-shelf-shade",
    },
  ],
};

export const minimarketSign: Drawing = {
  box: [0, 0, 612, 250],
  pivot: [0, 250],
  paths: [
    {
      d: "M262 50V66M350 50V66",
      stroke: { color: ["ink", 0.6], width: 2, cap: "round", join: "round" },
    },
    {
      d: "M250 64H362A7 7 0 0 1 369 71V88A7 7 0 0 1 362 95H250A7 7 0 0 1 243 88V71A7 7 0 0 1 250 64Z",
      fill: "cream",
      stroke: { color: "ink", width: 3 },
    },
    {
      d: "M252.43 85.74Q252.43 85.37 252.45 84.56Q252.46 83.75 252.49 82.67Q252.52 81.59 252.55 80.4Q252.59 79.21 252.61 78.06Q252.64 76.92 252.67 75.97Q252.7 75.03 252.71 74.44Q252.73 73.85 252.73 73.79Q253.34 73.75 254.14 73.71Q254.95 73.66 255.82 73.63Q256.68 73.59 257.44 73.59Q258.61 73.59 259.5 73.88Q260.4 74.16 260.9 74.8Q261.41 75.45 261.41 76.5Q261.41 77.29 261.04 77.82Q260.66 78.34 260.14 78.63Q259.63 78.92 259.19 79Q259.24 79 259.29 79Q259.35 79 259.44 79.01Q260.3 79.07 260.93 79.44Q261.55 79.81 261.89 80.4Q262.23 81 262.23 81.78Q262.23 83.09 261.74 83.91Q261.26 84.74 260.35 85.19Q259.44 85.64 258.15 85.81Q256.86 85.98 255.26 85.98Q254.44 85.98 253.69 85.92Q252.94 85.87 252.43 85.74ZM256.32 82.46Q256.41 82.47 256.54 82.47Q256.67 82.47 256.82 82.47Q257.13 82.47 257.46 82.41Q257.78 82.36 258.07 82.25Q258.36 82.14 258.54 81.98Q258.72 81.81 258.72 81.57Q258.72 81.43 258.68 81.29Q258.64 81.15 258.5 81.03Q258.36 80.91 258.07 80.84Q257.78 80.78 257.29 80.78Q257.13 80.78 256.97 80.78Q256.8 80.78 256.63 80.8Q256.45 80.81 256.23 80.84ZM256.19 77.86Q256.33 77.86 256.46 77.86Q256.59 77.86 256.71 77.86Q257.27 77.86 257.77 77.67Q258.27 77.48 258.27 77.02Q258.27 76.7 257.99 76.49Q257.72 76.28 257.33 76.28Q257.09 76.28 256.75 76.31Q256.41 76.35 256.12 76.39ZM272.88 84.58Q272.57 84.94 272.15 85.23Q271.73 85.53 271.17 85.73Q270.62 85.93 269.91 86.04Q269.21 86.15 268.36 86.15Q266.91 86.15 265.78 85.62Q264.64 85.1 264 84.04Q263.35 82.99 263.35 81.39Q263.35 79.74 264 78.5Q264.65 77.27 265.84 76.59Q267.03 75.9 268.64 75.9Q270.67 75.9 271.87 76.97Q273.07 78.04 273.07 80Q273.07 80.38 273.04 80.67Q273.01 80.96 272.94 81.3Q272.78 81.29 272.27 81.28Q271.75 81.27 271.12 81.26Q270.48 81.25 269.96 81.24Q269.44 81.23 269.28 81.23Q268.55 81.23 267.92 81.29Q267.3 81.35 266.95 81.42Q266.95 81.54 266.96 81.65Q266.98 81.77 267.02 81.88Q267.12 82.14 267.35 82.32Q267.58 82.5 267.9 82.59Q268.22 82.68 268.59 82.68Q268.86 82.68 269.12 82.65Q269.37 82.61 269.63 82.51Q269.9 82.41 270.16 82.24Q270.42 82.07 270.7 81.8Q270.76 81.85 271.04 82.13Q271.32 82.42 271.68 82.84Q272.04 83.25 272.37 83.72Q272.71 84.18 272.88 84.58ZM267.11 79.31Q267.38 79.26 267.81 79.23Q268.23 79.19 268.81 79.19Q269.14 79.19 269.44 79.2Q269.73 79.21 269.86 79.22Q269.86 79.09 269.81 78.93Q269.74 78.69 269.56 78.51Q269.37 78.32 269.11 78.21Q268.84 78.11 268.51 78.11Q268.04 78.11 267.74 78.32Q267.43 78.53 267.29 78.82Q267.14 79.1 267.11 79.31ZM278.71 86.73Q277.44 86.73 276.48 86.45Q275.52 86.17 274.93 85.84Q274.34 85.51 274.16 85.34Q274.21 85.14 274.4 84.7Q274.6 84.27 274.87 83.76Q275.14 83.25 275.41 82.8Q275.69 82.36 275.9 82.15Q276.38 82.5 276.9 82.85Q277.41 83.19 277.9 83.41Q278.39 83.63 278.77 83.63Q278.99 83.63 279.15 83.59Q279.32 83.55 279.41 83.45Q279.5 83.36 279.5 83.19Q279.5 83 279.2 82.74Q278.89 82.49 278.44 82.22Q277.99 81.96 277.55 81.76Q276.86 81.45 276.24 81.01Q275.61 80.57 275.22 79.91Q274.83 79.26 274.83 78.31Q274.83 77.33 275.41 76.66Q276 75.99 276.95 75.64Q277.89 75.29 278.95 75.29Q279.85 75.29 280.91 75.56Q281.97 75.83 282.7 76.41Q282.64 76.6 282.42 77.05Q282.19 77.5 281.86 78.02Q281.52 78.54 281.14 78.99Q280.8 78.63 280.26 78.31Q279.71 77.98 279.15 77.98Q278.95 77.98 278.74 78.02Q278.53 78.06 278.39 78.16Q278.25 78.26 278.25 78.44Q278.25 78.63 278.42 78.79Q278.59 78.95 278.94 79.13Q279.3 79.3 279.83 79.54Q280.26 79.73 280.8 80.03Q281.34 80.33 281.84 80.76Q282.34 81.19 282.67 81.77Q283 82.35 283 83.1Q283 84.34 282.4 85.15Q281.8 85.95 280.83 86.34Q279.85 86.73 278.71 86.73ZM289.15 86.16Q286.62 86.16 285.28 84.86Q283.95 83.55 283.95 81.04Q283.95 79.31 284.63 78.19Q285.31 77.06 286.52 76.5Q287.73 75.95 289.3 75.95Q290.86 75.95 291.91 76.66Q292.96 77.36 293.49 78.6Q294.03 79.84 294.03 81.46Q294.03 82.88 293.46 83.94Q292.9 84.99 291.82 85.58Q290.73 86.16 289.15 86.16ZM289.03 82.75Q289.38 82.75 289.69 82.63Q290 82.51 290.23 82.28Q290.46 82.04 290.6 81.67Q290.73 81.31 290.73 80.82Q290.73 80.18 290.53 79.69Q290.33 79.2 289.97 78.93Q289.61 78.66 289.11 78.66Q288.52 78.66 288.16 78.98Q287.8 79.3 287.65 79.78Q287.5 80.25 287.5 80.71Q287.5 81.57 287.89 82.16Q288.28 82.75 289.03 82.75ZM301.62 86.55Q301.52 86.31 301.3 85.93Q301.08 85.54 300.79 85.11Q300.5 84.68 300.18 84.27Q299.86 83.86 299.55 83.56Q299.24 83.26 298.98 83.16Q298.89 83.22 298.75 83.32Q298.61 83.43 298.5 83.52Q298.39 83.62 298.33 83.66Q298.32 84.07 298.31 84.44Q298.29 84.81 298.28 85.14Q298.26 85.46 298.24 85.73Q298.22 86 298.21 86.2Q297.76 86.25 297.32 86.27Q296.88 86.29 296.46 86.29Q295.88 86.29 295.37 86.26Q294.86 86.22 294.5 86.18Q294.51 85.95 294.55 85.17Q294.6 84.39 294.65 83.25Q294.71 82.11 294.78 80.78Q294.84 79.44 294.91 78.09Q294.98 76.74 295.03 75.54Q295.08 74.34 295.11 73.47Q295.15 72.61 295.15 72.25Q295.54 72.22 295.93 72.19Q296.31 72.17 296.69 72.17Q297.26 72.17 297.79 72.23Q298.32 72.29 298.78 72.43Q298.78 73.19 298.77 74.05Q298.75 74.91 298.71 75.77Q298.68 76.63 298.64 77.41Q298.59 78.19 298.56 78.79Q298.52 79.4 298.48 79.73Q298.93 79.26 299.48 78.79Q300.04 78.31 300.64 77.85Q301.25 77.39 301.84 76.97Q302.43 76.54 302.95 76.18Q303.12 76.34 303.4 76.69Q303.68 77.03 303.98 77.45Q304.29 77.87 304.56 78.27Q304.83 78.67 304.98 78.93Q304.57 79.21 304.08 79.54Q303.59 79.87 303.12 80.21Q302.64 80.54 302.25 80.82Q301.85 81.1 301.63 81.26Q301.9 81.43 302.23 81.71Q302.57 81.99 302.93 82.36Q303.3 82.73 303.67 83.18Q304.05 83.63 304.42 84.13Q304.79 84.64 305.12 85.2Q304.94 85.32 304.47 85.51Q304 85.71 303.43 85.92Q302.86 86.14 302.36 86.32Q301.86 86.49 301.62 86.55ZM317.25 85.67Q316.95 85.92 316.11 86.17Q315.28 86.41 314.32 86.41Q313.1 86.41 312.46 85.89Q311.81 85.36 311.57 84.39Q311.33 83.42 311.33 82.09Q311.33 80.92 311.35 79.83Q311.37 78.74 311.41 77.74Q311.44 76.73 311.48 75.8Q311.52 74.88 311.57 74.03Q311.62 73.18 311.67 72.42Q312.51 72.37 313.22 72.37Q313.66 72.37 314.1 72.39Q314.55 72.41 315.1 72.45Q315.04 73.38 314.97 74.43Q314.91 75.47 314.85 76.51Q314.79 77.55 314.74 78.48Q314.7 79.41 314.67 80.11Q314.64 80.82 314.64 81.19Q314.64 81.73 314.68 82.17Q314.73 82.61 314.87 82.87Q315.02 83.12 315.31 83.12Q315.61 83.12 315.8 83.01Q316 82.89 316.12 82.7Q316.19 82.85 316.36 83.27Q316.52 83.7 316.72 84.21Q316.91 84.73 317.06 85.14Q317.21 85.55 317.25 85.67ZM321.48 85.97Q321.31 85.98 320.74 86.02Q320.18 86.06 319.54 86.06Q319.11 86.06 318.64 86.03Q318.18 86.01 317.73 85.95Q317.77 85.71 317.83 84.96Q317.9 84.2 317.97 83.18Q318.04 82.16 318.11 81.07Q318.17 79.98 318.21 79.02Q318.25 78.06 318.25 77.47Q318.5 77.45 318.96 77.43Q319.42 77.41 319.95 77.39Q320.48 77.37 320.97 77.36Q321.45 77.35 321.74 77.35Q321.8 77.67 321.84 78.4Q321.88 79.14 321.88 80.04Q321.88 80.9 321.85 81.82Q321.82 82.73 321.77 83.57Q321.72 84.41 321.64 85.05Q321.57 85.69 321.48 85.97ZM320.09 76.29Q319.1 76.29 318.39 75.72Q317.68 75.15 317.68 74.18Q317.68 73.54 318.01 73.07Q318.35 72.61 318.87 72.35Q319.4 72.1 319.98 72.1Q320.91 72.1 321.54 72.69Q322.17 73.28 322.17 74.22Q322.17 75.1 321.57 75.7Q320.97 76.29 320.09 76.29ZM323.73 86.02Q323.7 85.69 323.67 84.91Q323.65 84.14 323.61 83.08Q323.57 82.03 323.53 80.82Q323.49 79.61 323.47 78.38Q323.44 77.16 323.41 76.06Q323.38 74.96 323.37 74.12Q323.35 73.27 323.35 72.84Q323.48 72.81 324.44 72.63Q325.4 72.45 326.87 72.22Q326.87 72.77 326.88 73.77Q326.89 74.78 326.92 76.03Q326.95 77.27 327.03 78.53Q327.28 78.27 327.61 78.04Q327.94 77.81 328.32 77.64Q328.7 77.47 329.12 77.37Q329.54 77.28 329.96 77.28Q331.04 77.28 331.88 77.75Q332.72 78.23 333.2 79.22Q333.68 80.21 333.68 81.75Q333.68 83.7 332.65 84.85Q331.62 86 329.92 86Q329.27 86 328.74 85.81Q328.22 85.62 327.86 85.36Q327.5 85.11 327.37 84.92Q327.38 85.1 327.39 85.38Q327.41 85.67 327.43 85.9Q327.45 86.13 327.45 86.18Q326.39 86.19 325.43 86.15Q324.47 86.11 323.73 86.02ZM327.27 82.41Q327.42 82.49 327.67 82.57Q327.92 82.65 328.22 82.7Q328.51 82.75 328.79 82.75Q329.6 82.75 329.96 82.43Q330.32 82.11 330.32 81.45Q330.32 81.13 330.22 80.86Q330.11 80.59 329.86 80.43Q329.62 80.27 329.21 80.27Q328.65 80.27 328.25 80.44Q327.85 80.6 327.6 80.83Q327.34 81.06 327.21 81.24Q327.21 81.31 327.21 81.42Q327.22 81.54 327.22 81.68Q327.23 81.82 327.24 81.97Q327.25 82.11 327.25 82.23Q327.26 82.34 327.27 82.41ZM340.84 76.84Q341.15 76.74 341.7 76.68Q342.26 76.62 342.78 76.62Q343.22 76.62 343.74 76.66Q344.27 76.7 344.61 76.76Q344.71 77.42 344.76 78.08Q344.8 78.74 344.8 79.39Q344.8 80.88 344.54 82.19Q344.28 83.49 343.69 84.48Q343.1 85.48 342.13 86.04Q341.15 86.61 339.74 86.61Q338.25 86.61 337.28 86.02Q336.31 85.44 335.77 84.39Q335.23 83.33 335.01 81.91Q334.79 80.48 334.79 78.81Q334.79 78.23 334.81 77.63Q334.84 77.02 334.88 76.41Q335.19 76.38 335.69 76.35Q336.19 76.33 336.59 76.33Q337.19 76.33 337.8 76.39Q338.4 76.44 338.74 76.55Q338.69 77.06 338.65 77.75Q338.6 78.44 338.6 79.17Q338.6 80.14 338.69 81.05Q338.78 81.95 339.05 82.53Q339.32 83.11 339.86 83.11Q340.38 83.11 340.64 82.59Q340.91 82.07 341 81.25Q341.1 80.44 341.1 79.58Q341.1 78.76 341.02 78.02Q340.95 77.28 340.84 76.84ZM349.36 77.43Q349.53 77.03 349.92 76.65Q350.31 76.26 350.89 76.01Q351.46 75.76 352.17 75.76Q352.59 75.76 353.01 75.85Q353.43 75.95 353.6 76.08L352.87 79.84Q352.67 79.77 352.36 79.67Q352.04 79.57 351.68 79.57Q351.32 79.57 351 79.68Q350.68 79.79 350.41 80Q350.14 80.21 349.89 80.51Q349.97 80.99 350.08 81.77Q350.19 82.55 350.29 83.39Q350.4 84.22 350.47 84.9Q350.54 85.58 350.54 85.89Q349.7 86 348.63 86.04Q347.57 86.08 346.55 86.08Q346.55 85.34 346.51 84.29Q346.47 83.25 346.39 82.1Q346.31 80.94 346.21 79.83Q346.11 78.71 346 77.82Q345.89 76.92 345.77 76.41Q346.36 76.25 347.05 76.12Q347.74 75.98 348.28 75.89Q348.82 75.81 348.96 75.8Q349.08 76.03 349.22 76.55Q349.36 77.07 349.36 77.43ZM358.18 81.54Q357.83 81.54 357.22 81.53Q356.61 81.51 355.99 81.47Q355.38 81.43 354.97 81.38Q354.89 80.49 354.83 79.58Q354.76 78.67 354.71 77.74Q354.65 76.81 354.62 75.86Q354.58 74.91 354.56 73.95Q354.54 72.99 354.54 72.01L358.96 72.19Q358.92 72.5 358.84 73.33Q358.76 74.16 358.66 75.27Q358.56 76.39 358.46 77.57Q358.36 78.76 358.28 79.81Q358.21 80.86 358.18 81.54ZM356.71 86.25Q355.73 86.25 355.05 85.63Q354.37 85.02 354.37 84.07Q354.37 83.14 355.04 82.6Q355.71 82.06 356.67 82.06Q357.62 82.06 358.29 82.62Q358.96 83.18 358.96 84.02Q358.96 85.05 358.31 85.65Q357.67 86.25 356.71 86.25Z",
      fill: "red-shade",
    },
  ],
};

// Paper flags for the evening, 4 from the top. They reach past both ends of the box.
export const minimarketFlags: Drawing = {
  box: [0, 0, 612, 70],
  pivot: [0, 0],
  paths: [
    {
      d: "M-250 34C-220 58 -158 58 -128 34",
      stroke: { color: "palm-leaf-shade", width: 2.2, cap: "round", join: "round" },
    },
    { d: "M-248.4 39.0H-235.4L-241.9 53.5Z", fill: "red" },
    { d: "M-229.0 47.0H-216.0L-222.5 61.5Z", fill: "smile" },
    { d: "M-207.0 51.0H-194.0L-200.5 65.5Z", fill: "patience-good" },
    { d: "M-184.0 51.0H-171.0L-177.5 65.5Z", fill: "blue" },
    { d: "M-162.0 47.0H-149.0L-155.5 61.5Z", fill: "pink" },
    { d: "M-142.6 39.0H-129.6L-136.1 53.5Z", fill: "purple" },
    {
      d: "M-128 34C-98 58 -36 58 -6 34",
      stroke: { color: "palm-leaf-shade", width: 2.2, cap: "round", join: "round" },
    },
    { d: "M-126.4 39.0H-113.4L-119.9 53.5Z", fill: "red" },
    { d: "M-107.0 47.0H-94.0L-100.5 61.5Z", fill: "smile" },
    { d: "M-85.0 51.0H-72.0L-78.5 65.5Z", fill: "patience-good" },
    { d: "M-62.0 51.0H-49.0L-55.5 65.5Z", fill: "blue" },
    { d: "M-40.0 47.0H-27.0L-33.5 61.5Z", fill: "pink" },
    { d: "M-20.6 39.0H-7.6L-14.1 53.5Z", fill: "purple" },
    {
      d: "M-6 34C24 58 86 58 116 34",
      stroke: { color: "palm-leaf-shade", width: 2.2, cap: "round", join: "round" },
    },
    { d: "M-4.4 39.0H8.6L2.1 53.5Z", fill: "red" },
    { d: "M15.0 47.0H28.0L21.5 61.5Z", fill: "smile" },
    { d: "M37.0 51.0H50.0L43.5 65.5Z", fill: "patience-good" },
    { d: "M60.0 51.0H73.0L66.5 65.5Z", fill: "blue" },
    { d: "M82.0 47.0H95.0L88.5 61.5Z", fill: "pink" },
    { d: "M101.4 39.0H114.4L107.9 53.5Z", fill: "purple" },
    {
      d: "M116 34C146 58 208 58 238 34",
      stroke: { color: "palm-leaf-shade", width: 2.2, cap: "round", join: "round" },
    },
    { d: "M117.6 39.0H130.6L124.1 53.5Z", fill: "red" },
    { d: "M137.0 47.0H150.0L143.5 61.5Z", fill: "smile" },
    { d: "M159.0 51.0H172.0L165.5 65.5Z", fill: "patience-good" },
    { d: "M182.0 51.0H195.0L188.5 65.5Z", fill: "blue" },
    { d: "M204.0 47.0H217.0L210.5 61.5Z", fill: "pink" },
    { d: "M223.4 39.0H236.4L229.9 53.5Z", fill: "purple" },
    {
      d: "M238 34C268 58 330 58 360 34",
      stroke: { color: "palm-leaf-shade", width: 2.2, cap: "round", join: "round" },
    },
    { d: "M239.6 39.0H252.6L246.1 53.5Z", fill: "red" },
    { d: "M259.0 47.0H272.0L265.5 61.5Z", fill: "smile" },
    { d: "M281.0 51.0H294.0L287.5 65.5Z", fill: "patience-good" },
    { d: "M304.0 51.0H317.0L310.5 65.5Z", fill: "blue" },
    { d: "M326.0 47.0H339.0L332.5 61.5Z", fill: "pink" },
    { d: "M345.4 39.0H358.4L351.9 53.5Z", fill: "purple" },
    {
      d: "M360 34C390 58 452 58 482 34",
      stroke: { color: "palm-leaf-shade", width: 2.2, cap: "round", join: "round" },
    },
    { d: "M361.6 39.0H374.6L368.1 53.5Z", fill: "red" },
    { d: "M381.0 47.0H394.0L387.5 61.5Z", fill: "smile" },
    { d: "M403.0 51.0H416.0L409.5 65.5Z", fill: "patience-good" },
    { d: "M426.0 51.0H439.0L432.5 65.5Z", fill: "blue" },
    { d: "M448.0 47.0H461.0L454.5 61.5Z", fill: "pink" },
    { d: "M467.4 39.0H480.4L473.9 53.5Z", fill: "purple" },
    {
      d: "M482 34C512 58 574 58 604 34",
      stroke: { color: "palm-leaf-shade", width: 2.2, cap: "round", join: "round" },
    },
    { d: "M483.6 39.0H496.6L490.1 53.5Z", fill: "red" },
    { d: "M503.0 47.0H516.0L509.5 61.5Z", fill: "smile" },
    { d: "M525.0 51.0H538.0L531.5 65.5Z", fill: "patience-good" },
    { d: "M548.0 51.0H561.0L554.5 65.5Z", fill: "blue" },
    { d: "M570.0 47.0H583.0L576.5 61.5Z", fill: "pink" },
    { d: "M589.4 39.0H602.4L595.9 53.5Z", fill: "purple" },
    {
      d: "M604 34C634 58 696 58 726 34",
      stroke: { color: "palm-leaf-shade", width: 2.2, cap: "round", join: "round" },
    },
    { d: "M605.6 39.0H618.6L612.1 53.5Z", fill: "red" },
    { d: "M625.0 47.0H638.0L631.5 61.5Z", fill: "smile" },
    { d: "M647.0 51.0H660.0L653.5 65.5Z", fill: "patience-good" },
    { d: "M670.0 51.0H683.0L676.5 65.5Z", fill: "blue" },
    { d: "M692.0 47.0H705.0L698.5 61.5Z", fill: "pink" },
    { d: "M711.4 39.0H724.4L717.9 53.5Z", fill: "purple" },
  ],
};

// The warm light over the whole room in the evening, under the awning and the counter.
export const minimarketGlow: Drawing = {
  box: [0, 0, 612, 250],
  pivot: [0, 250],
  paths: [
    {
      d: "M0 0H612V250H0Z",
      fill: {
        kind: "linear",
        from: [0, 0],
        to: [0, 250],
        stops: [
          [0, ["sunset-low", 0.2]],
          [1, ["sunset-top", 0.06]],
        ],
      },
    },
  ],
};

// 216 high, as in scene.ts. The game stretches them down to the counter.
export const minimarketPostLeft: Drawing = {
  box: [0, 0, 30, 216],
  pivot: [0, 0],
  paths: [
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
    {
      d: "M0 0H16V216H0Z",
      fill: {
        kind: "linear",
        from: [0, 0],
        to: [16, 0],
        stops: [
          [0, "mini-shelf-shade"],
          [0.35, "paper"],
          [0.65, "mini-shelf"],
          [1, "tray-shade"],
        ],
      },
    },
  ],
};

export const minimarketPostRight: Drawing = {
  box: [0, 0, 26, 216],
  pivot: [26, 0],
  paths: [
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
    {
      d: "M14 0H26V216H14Z",
      fill: {
        kind: "linear",
        from: [14, 0],
        to: [26, 0],
        stops: [
          [0, "mini-shelf-shade"],
          [0.35, "paper"],
          [0.65, "mini-shelf"],
          [1, "tray-shade"],
        ],
      },
    },
  ],
};

// A narrow scene shows the left of it.
export const minimarketAwning: Drawing = {
  box: [0, 0, 918, 34],
  pivot: [0, 0],
  paths: [
    { d: "M0 0H51V20A25.500 14 0 0 1 0 20Z", fill: "purple" },
    { d: "M51 0H102V20A25.500 14 0 0 1 51 20Z", fill: "cream" },
    { d: "M102 0H153V20A25.500 14 0 0 1 102 20Z", fill: "purple" },
    { d: "M153 0H204V20A25.500 14 0 0 1 153 20Z", fill: "cream" },
    { d: "M204 0H255V20A25.500 14 0 0 1 204 20Z", fill: "purple" },
    { d: "M255 0H306V20A25.500 14 0 0 1 255 20Z", fill: "cream" },
    { d: "M306 0H357V20A25.500 14 0 0 1 306 20Z", fill: "purple" },
    { d: "M357 0H408V20A25.500 14 0 0 1 357 20Z", fill: "cream" },
    { d: "M408 0H459V20A25.500 14 0 0 1 408 20Z", fill: "purple" },
    { d: "M459 0H510V20A25.500 14 0 0 1 459 20Z", fill: "cream" },
    { d: "M510 0H561V20A25.500 14 0 0 1 510 20Z", fill: "purple" },
    { d: "M561 0H612V20A25.500 14 0 0 1 561 20Z", fill: "cream" },
    { d: "M612 0H663V20A25.500 14 0 0 1 612 20Z", fill: "purple" },
    { d: "M663 0H714V20A25.500 14 0 0 1 663 20Z", fill: "cream" },
    { d: "M714 0H765V20A25.500 14 0 0 1 714 20Z", fill: "purple" },
    { d: "M765 0H816V20A25.500 14 0 0 1 765 20Z", fill: "cream" },
    { d: "M816 0H867V20A25.500 14 0 0 1 816 20Z", fill: "purple" },
    { d: "M867 0H918V20A25.500 14 0 0 1 867 20Z", fill: "cream" },
  ],
};

// The hanging snacks and their shadow. They sway around the top.
export const minimarketHang: Drawing = {
  box: [0, 0, 40, 150],
  pivot: [20, 0],
  paths: [
    {
      d: "M8 15L12 12L16 15L20 12L24 15L28 12L32 15L36 12L40 15L40 47L36 50L32 47L28 50L24 47L20 50L16 47L12 50L8 47ZM8 55L12 52L16 55L20 52L24 55L28 52L32 55L36 52L40 55L40 87L36 90L32 87L28 90L24 87L20 90L16 87L12 90L8 87ZM8 95L12 92L16 95L20 92L24 95L28 92L32 95L36 92L40 95L40 127L36 130L32 127L28 130L24 127L20 130L16 127L12 130L8 127Z",
      fill: "shade-hang",
    },
    { d: "M24 -10L24 132", stroke: { color: "shade-hang", width: 4, cap: "round" } },
    { d: "M20 -14V128", stroke: { color: "tray-shade", width: 4, cap: "round", join: "round" } },
    {
      d: "M4 11L8 8L12 11L16 8L20 11L24 8L28 11L32 8L36 11L36 43L32 46L28 43L24 46L20 43L16 46L12 43L8 46L4 43Z",
      fill: "smile",
    },
    { d: "M28 11L32 8L36 11L36 43L32 46L28 43Z", fill: ["ink", 0.14] },
    {
      d: "M10 26C10 22.41 14.03 19.5 19 19.5C23.97 19.5 28 22.41 28 26C28 29.59 23.97 32.5 19 32.5C14.03 32.5 10 29.59 10 26Z",
      fill: "paper",
    },
    { d: "M13 27C15 22 18 30 21 25C23 22 24 26 25 27", fill: "oyen" },
    {
      d: "M4 51L8 48L12 51L16 48L20 51L24 48L28 51L32 48L36 51L36 83L32 86L28 83L24 86L20 83L16 86L12 83L8 86L4 83Z",
      fill: "note-purple",
    },
    { d: "M28 51L32 48L36 51L36 83L32 86L28 83Z", fill: ["ink", 0.14] },
    {
      d: "M10 66C10 62.41 14.03 59.5 19 59.5C23.97 59.5 28 62.41 28 66C28 69.59 23.97 72.5 19 72.5C14.03 72.5 10 69.59 10 66Z",
      fill: "paper",
    },
    { d: "M13 67C15 62 18 70 21 65C23 62 24 66 25 67", fill: "oyen" },
    {
      d: "M4 91L8 88L12 91L16 88L20 91L24 88L28 91L32 88L36 91L36 123L32 126L28 123L24 126L20 123L16 126L12 123L8 126L4 123Z",
      fill: "key-edge",
    },
    { d: "M28 91L32 88L36 91L36 123L32 126L28 123Z", fill: ["ink", 0.14] },
    {
      d: "M10 106C10 102.41 14.03 99.5 19 99.5C23.97 99.5 28 102.41 28 106C28 109.59 23.97 112.5 19 112.5C14.03 112.5 10 109.59 10 106Z",
      fill: "paper",
    },
    { d: "M13 107C15 102 18 110 21 105C23 102 24 106 25 107", fill: "oyen" },
  ],
};
