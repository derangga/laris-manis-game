import "./later-colors";
import type { ColorName } from "./colors";
import { repainted } from "./bakery-jar";
import type { Drawing } from "./format";
import { regulars } from "./regulars";

// The same parts as `regulars`, in the same 160 x 200 person box. Eyes, faces and arms come from there.
const satpamTorso: Drawing = {
  box: [14, 104, 132, 98],
  pivot: [80, 200],
  paths: [
    { d: "M14 200C14 150 40 130 80 130S146 150 146 200Z", fill: "khaki" },
    { d: "M104 134C132 142 146 162 146 200H112C116 176 114 152 104 134Z", fill: ["ink", 0.14] },
    { d: "M14 200C14 160 32 140 58 133C38 146 28 166 27 200Z", fill: ["paper", 0.22] },
    { d: "M58 131L80 150L102 131L94 127H66Z", fill: "khaki-shade" },
    { d: "M60 129L80 148L70 158L52 137ZM100 129L80 148L90 158L108 137Z", fill: "khaki" },
    { d: "M80 150V200", stroke: { color: "khaki-shade", width: 2.6, cap: "round", join: "round" } },
    {
      d: "M26.24 150.41L44.51 142.28C46.02 141.6 47.79 142.28 48.47 143.8L49.69 146.54C50.36 148.06 49.69 149.83 48.17 150.5L29.9 158.64C28.38 159.31 26.61 158.63 25.94 157.11L24.72 154.37C24.04 152.86 24.72 151.09 26.24 150.41Z",
      fill: "choco",
    },
    {
      d: "M115.49 142.28L133.76 150.41C135.28 151.09 135.96 152.86 135.28 154.37L134.06 157.11C133.39 158.63 131.62 159.31 130.1 158.64L111.83 150.5C110.31 149.83 109.64 148.06 110.31 146.54L111.53 143.8C112.21 142.28 113.98 141.6 115.49 142.28Z",
      fill: "choco",
    },
    {
      d: "M100 166H124A2 2 0 0 1 126 168V178A2 2 0 0 1 124 180H100A2 2 0 0 1 98 178V168A2 2 0 0 1 100 166Z",
      fill: "paper",
    },
    { d: "M103 173H121", stroke: { color: ["ink", 0.5], width: 3, cap: "round", join: "round" } },
    {
      d: "M58 136C50 158 52 176 62 182",
      stroke: { color: "red", width: 4, cap: "round", join: "round" },
    },
    { d: "M56 180H72A8 8 0 1 1 60 191L56 190Z", fill: "tray" },
    { d: "M63 189a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z", fill: "tray-shade" },
    {
      d: "M79 104H81A13 13 0 0 1 94 117V127A13 13 0 0 1 81 140H79A13 13 0 0 1 66 127V117A13 13 0 0 1 79 104Z",
      fill: "skin-bapak-shade",
    },
  ],
};

const satpamHead: Drawing = {
  box: [29, 31, 102, 86],
  pivot: [80, 114],
  paths: [
    { d: "M29 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-bapak" },
    { d: "M115 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-bapak-shade" },
    { d: "M38 74a42 43 0 1 0 84 0a42 43 0 1 0 -84 0Z", fill: "skin-bapak" },
    {
      d: "M94.6 33.1C122 41.8 129 92 98.9 112.700C127 107.500 125.4 34 94.6 33.1Z",
      fill: "skin-bapak-shade",
    },
    {
      d: "M38 70C36 58 38 50 44 46H116C122 50 124 58 122 70C119 62 116 58 112 56H48C44 58 41 62 38 70Z",
      fill: "hair-dark",
    },
    { d: "M42.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.35] },
    { d: "M100.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.35] },
  ],
};

const satpamCover: Drawing = {
  box: [32, 3, 115, 101],
  pivot: [80, 114],
  paths: [
    {
      d: "M80 91C72 84 60 87 57 94C55 98 50 97 49 92C46 102 56 106 64 103C71 101 76 99 80 96C84 99 89 101 96 103C104 106 114 102 111 92C110 97 105 98 103 94C100 87 88 84 80 91Z",
      fill: "hair-dark",
    },
    {
      d: "M34 50C28 30 44 4 82 4C116 2 144 18 146 34C147 44 134 48 122 46C98 40 58 42 34 50Z",
      fill: "jacket",
    },
    {
      d: "M112 8C134 14 145 24 146 34C147 44 134 48 122 46C130 36 126 18 112 8Z",
      fill: ["ink", 0.28],
    },
    { d: "M33 46C58 36 100 35 124 42L125 52C100 45 58 46 35 56Z", fill: "peci" },
    { d: "M52 14L62 18V28C62 34 57 37 52 39C47 37 42 34 42 28V18Z", fill: "gold" },
    { d: "M52 20L54 25L59 25L55 28L56.500 33L52 30L47.500 33L49 28L45 25L50 25Z", fill: "red" },
  ],
};

const dinoTorso: Drawing = {
  box: [14, -16, 132, 217],
  pivot: [80, 200],
  paths: [
    {
      d: "M30 40L14 22L38 20ZM50 16L46 -8L70 6ZM80 4L92 -16L102 8ZM112 16L134 2L130 30Z",
      fill: "oyen",
    },
    { d: "M92 -16L102 8L92 6ZM134 2L130 30L122 22Z", fill: "oyen-stripe" },
    { d: "M14 200C14 150 40 130 80 130S146 150 146 200Z", fill: "dino" },
    { d: "M104 134C132 142 146 162 146 200H112C116 176 114 152 104 134Z", fill: ["ink", 0.14] },
    { d: "M14 200C14 160 32 140 58 133C38 146 28 166 27 200Z", fill: ["paper", 0.22] },
    { d: "M52 200C50 166 62 148 80 148S110 166 108 200Z", fill: "cream" },
    {
      d: "M53 176H107M52 190H108",
      stroke: { color: "bamboo-light", width: 3, cap: "round", join: "round" },
    },
    {
      d: "M79 104H81A13 13 0 0 1 94 117V127A13 13 0 0 1 81 140H79A13 13 0 0 1 66 127V117A13 13 0 0 1 79 104Z",
      fill: "skin-kid-shade",
    },
  ],
};

const dinoHead: Drawing = {
  box: [29, 31, 102, 86],
  pivot: [80, 114],
  paths: [
    { d: "M29 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-kid" },
    { d: "M115 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-kid-shade" },
    { d: "M38 74a42 43 0 1 0 84 0a42 43 0 1 0 -84 0Z", fill: "skin-kid" },
    {
      d: "M94.6 33.1C122 41.8 129 92 98.9 112.700C127 107.500 125.4 34 94.6 33.1Z",
      fill: "skin-kid-shade",
    },
    { d: "M42.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.6] },
    { d: "M100.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.6] },
  ],
};

const dinoCover: Drawing = {
  box: [17, -2, 126, 144],
  pivot: [80, 114],
  paths: [
    {
      d: "M80 -2C34 -2 14 32 18 78C20 112 38 142 80 142S140 112 142 78C146 32 126 -2 80 -2ZM80 46C102 46 114 60 114 80C114 104 100 119 80 119S46 104 46 80C46 60 58 46 80 46Z",
      fill: "dino",
    },
    {
      d: "M108 5C132 16 145 42 142 78C140 112 122 142 80 142C100 138 122 118 126 78C129 44 124 20 108 5Z",
      fill: "dino-shade",
    },
    {
      d: "M50 62L56 72L62 50ZM66 48L72 60L79 46ZM82 46L88 60L95 48ZM98 50L104 72L110 62Z",
      fill: "paper",
    },
    { d: "M37 20a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z", fill: "paper" },
    { d: "M95 20a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z", fill: "paper" },
    { d: "M45.5 21a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0Z", fill: "face-eye" },
    { d: "M99.5 21a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0Z", fill: "face-eye" },
    { d: "M51.8 18a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z", fill: "paper" },
    { d: "M105.8 18a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z", fill: "paper" },
    { d: "M70.6 33a2.4 3.4 0 1 0 4.8 0a2.4 3.4 0 1 0 -4.8 0Z", fill: "dino-shade" },
    { d: "M84.6 33a2.4 3.4 0 1 0 4.8 0a2.4 3.4 0 1 0 -4.8 0Z", fill: "dino-shade" },
    { d: "M22 70a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z", fill: "dino-light" },
    { d: "M27.4 92a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "dino-light" },
    { d: "M124 56a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z", fill: ["dino-light", 0.6] },
  ],
};

const lariTorso: Drawing = {
  box: [14, -5, 150, 206],
  pivot: [80, 200],
  paths: [
    {
      d: "M104 6C132 -18 160 4 152 40C150 62 158 74 164 78C146 84 130 70 132 46C133 32 124 22 108 26Z",
      fill: "hair-dark",
    },
    {
      d: "M140 0C156 10 156 30 152 40C150 62 158 74 164 78C156 80 149 78 144 74C140 54 150 26 140 0Z",
      fill: "peci-light",
    },
    { d: "M14 200C14 150 40 130 80 130S146 150 146 200Z", fill: "lari" },
    { d: "M104 134C132 142 146 162 146 200H112C116 176 114 152 104 134Z", fill: ["ink", 0.14] },
    { d: "M14 200C14 160 32 140 58 133C38 146 28 166 27 200Z", fill: ["paper", 0.22] },
    { d: "M30 160L46 148L70 200H52ZM62 143L72 140L96 200H84Z", fill: "smile" },
    {
      d: "M79 104H81A13 13 0 0 1 94 117V127A13 13 0 0 1 81 140H79A13 13 0 0 1 66 127V117A13 13 0 0 1 79 104Z",
      fill: "skin-ibu-shade",
    },
    {
      d: "M52 126C56 146 104 146 108 126L118 132C124 152 122 176 116 190L100 186C104 170 104 158 100 150C86 158 72 158 60 150C56 160 56 176 60 190L42 192C36 174 36 150 42 132Z",
      fill: "paper",
    },
    {
      d: "M108 126L118 132C124 152 122 176 116 190L106 187.500C112 168 112 144 108 126Z",
      fill: "key-edge",
    },
    {
      d: "M101 177L117 181M43 182L59 180",
      stroke: { color: "lari-shade", width: 4, cap: "round", join: "round" },
    },
  ],
};

const lariHead: Drawing = {
  box: [29, 20, 102, 97],
  pivot: [80, 114],
  paths: [
    { d: "M29 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-ibu" },
    { d: "M115 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-ibu-shade" },
    { d: "M38 74a42 43 0 1 0 84 0a42 43 0 1 0 -84 0Z", fill: "skin-ibu" },
    {
      d: "M94.6 33.1C122 41.8 129 92 98.9 112.700C127 107.500 125.4 34 94.6 33.1Z",
      fill: "skin-ibu-shade",
    },
    { d: "M42.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.8] },
    { d: "M100.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.8] },
    {
      d: "M36 74C32 34 54 20 80 20S128 34 124 74C120 58 112 46 102 42C84 48 60 48 50 46C42 52 38 62 36 74Z",
      fill: "hair-dark",
    },
    { d: "M35 60C44 38 116 38 125 60L124 71C110 52 50 52 36 71Z", fill: "paper" },
    {
      d: "M37 65C48 46 112 46 123 65",
      stroke: { color: "lari", width: 4, cap: "round", join: "round" },
    },
    {
      d: "M58 28C66 24 76 23 86 25",
      stroke: { color: ["hair-grey", 0.7], width: 3, cap: "round", join: "round" },
    },
  ],
};

const lariCover: Drawing = {
  box: [99, 4, 24, 101],
  pivot: [80, 114],
  paths: [
    { d: "M116 84C116 84 109 93 109 98A7 7 0 0 0 123 98C123 93 116 84 116 84Z", fill: "water" },
    { d: "M111.5 98a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z", fill: "paper" },
    { d: "M99 14a8 10 0 1 0 16 0a8 10 0 1 0 -16 0Z", fill: "smile" },
  ],
};

const koperTorso: Drawing = {
  box: [-34, 104, 180, 98],
  pivot: [80, 200],
  paths: [
    {
      d: "M-26 128H8A8 8 0 0 1 16 136V194A8 8 0 0 1 8 202H-26A8 8 0 0 1 -34 194V136A8 8 0 0 1 -26 128Z",
      fill: "oyen",
    },
    { d: "M6 128H8A8 8 0 0 1 16 136V202H0C8 180 10 150 6 128Z", fill: "oyen-stripe" },
    {
      d: "M-20 128V112H2V128",
      stroke: { color: "tray-shade", width: 5, cap: "round", join: "round" },
    },
    {
      d: "M-20 140V200M-4 140V200",
      stroke: { color: "oyen-stripe", width: 2.6, cap: "round", join: "round" },
    },
    { d: "M-30 160a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", fill: "smile" },
    { d: "M-10 176L6 172L9 184L-7 188Z", fill: "water" },
    { d: "M14 200C14 150 40 130 80 130S146 150 146 200Z", fill: "om" },
    { d: "M104 134C132 142 146 162 146 200H112C116 176 114 152 104 134Z", fill: ["ink", 0.14] },
    { d: "M14 200C14 160 32 140 58 133C38 146 28 166 27 200Z", fill: ["paper", 0.22] },
    {
      d: "M34 170C39 172 39 180 34 184C29 180 29 172 34 170ZM26 180C28 176 33 177 34 181C31 184 27 184 26 180ZM42 180C40 176 35 177 34 181C37 184 41 184 42 180Z",
      fill: ["paper", 0.85],
    },
    {
      d: "M52 182C57 184 57 192 52 196C47 192 47 184 52 182ZM44 192C46 188 51 189 52 193C49 196 45 196 44 192ZM60 192C58 188 53 189 52 193C55 196 59 196 60 192Z",
      fill: ["paper", 0.85],
    },
    {
      d: "M124 168C129 170 129 178 124 182C119 178 119 170 124 168ZM116 178C118 174 123 175 124 179C121 182 117 182 116 178ZM132 178C130 174 125 175 124 179C127 182 131 182 132 178Z",
      fill: ["paper", 0.85],
    },
    {
      d: "M108 184C113 186 113 194 108 198C103 194 103 186 108 184ZM100 194C102 190 107 191 108 195C105 198 101 198 100 194ZM116 194C114 190 109 191 108 195C111 198 115 198 116 194Z",
      fill: ["paper", 0.85],
    },
    {
      d: "M128 186C133 188 133 196 128 200C123 196 123 188 128 186ZM120 196C122 192 127 193 128 197C125 200 121 200 120 196ZM136 196C134 192 129 193 128 197C131 200 135 200 136 196Z",
      fill: ["paper", 0.85],
    },
    {
      d: "M40 188C45 190 45 198 40 202C35 198 35 190 40 188ZM32 198C34 194 39 195 40 199C37 202 33 202 32 198ZM48 198C46 194 41 195 40 199C43 202 47 202 48 198Z",
      fill: ["paper", 0.85],
    },
    {
      d: "M79 104H81A13 13 0 0 1 94 117V127A13 13 0 0 1 81 140H79A13 13 0 0 1 66 127V117A13 13 0 0 1 79 104Z",
      fill: "skin-bapak-shade",
    },
  ],
};

const koperHead: Drawing = {
  box: [29, 9, 102, 117],
  pivot: [80, 114],
  paths: [
    { d: "M29 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-bapak" },
    { d: "M115 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-bapak-shade" },
    { d: "M38 74a42 43 0 1 0 84 0a42 43 0 1 0 -84 0Z", fill: "skin-bapak" },
    {
      d: "M94.6 33.1C122 41.8 129 92 98.9 112.700C127 107.500 125.4 34 94.6 33.1Z",
      fill: "skin-bapak-shade",
    },
    {
      d: "M37 80C32 62 32 42 46 32C50 20 64 12 80 14C90 6 112 8 118 22C128 30 130 56 123 80C122 74 120 70 118 66C118 60 114 54 108 50C96 54 72 52 60 42C56 50 46 56 43 66C41 71 39 75 37 80Z",
      fill: "hair-grey",
    },
    {
      d: "M105 11C111 12.800 115.600 16.400 118 22C128 30 130 56 123 80C122 74 120 70 118 66C118 60 114 54 108 50C118 40 116 22 105 11Z",
      fill: ["ink", 0.16],
    },
    {
      d: "M61 35C64 27 73 22 84 22M76 41C84 43 93 42 100 38",
      stroke: { color: ["paper", 0.5], width: 3, cap: "round", join: "round" },
    },
    { d: "M42.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.5] },
    { d: "M100.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.5] },
    { d: "M66 111C70 107 90 107 94 111C92 122 86 126 80 126S68 122 66 111Z", fill: "hair-grey" },
  ],
};

const koperCover: Drawing = {
  box: [57, 116, 46, 82],
  pivot: [80, 114],
  paths: [
    {
      d: "M67 118C57 128 58 146 66 172M93 118C103 128 102 146 94 172",
      stroke: { color: "peci", width: 4, cap: "round", join: "round" },
    },
    {
      d: "M63 170H97A5 5 0 0 1 102 175V193A5 5 0 0 1 97 198H63A5 5 0 0 1 58 193V175A5 5 0 0 1 63 170Z",
      fill: "peci",
    },
    {
      d: "M72 164H86A2 2 0 0 1 88 166V171A2 2 0 0 1 86 173H72A2 2 0 0 1 70 171V166A2 2 0 0 1 72 164Z",
      fill: "peci-light",
    },
    { d: "M69 185a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z", fill: "tray" },
    { d: "M73 185a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z", fill: "jacket" },
    { d: "M75.3 182.5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z", fill: "paper" },
    { d: "M92.4 176a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", fill: "red" },
  ],
};

const pantaiTorso: Drawing = {
  box: [14, 60, 132, 144],
  pivot: [80, 200],
  paths: [
    {
      d: "M30 60C20 90 22 128 34 146C46 150 52 138 50 124L48 70ZM130 60C140 90 138 128 126 146C114 150 108 138 110 124L112 70Z",
      fill: "rambut",
    },
    {
      d: "M130 60C140 90 138 128 126 146C121 147.500 117 146.500 114 143.500C126 122 128 92 122 64Z",
      fill: "rambut-shade",
    },
    { d: "M14 200C14 150 40 130 80 130S146 150 146 200Z", fill: "pantai" },
    { d: "M104 134C132 142 146 162 146 200H112C116 176 114 152 104 134Z", fill: ["ink", 0.14] },
    { d: "M14 200C14 160 32 140 58 133C38 146 28 166 27 200Z", fill: ["paper", 0.22] },
    { d: "M44 134L56 131C60 150 100 150 104 131L116 134C110 166 50 166 44 134Z", fill: "skin-ibu" },
    { d: "M28.4 176a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M36.4 176a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M32.4 172a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M32.4 180a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M33.4 176a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", fill: "smile" },
    { d: "M52.4 184a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M60.4 184a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M56.4 180a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M56.4 188a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M57.4 184a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", fill: "smile" },
    { d: "M76.4 178a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M84.4 178a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M80.4 174a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M80.4 182a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M81.4 178a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", fill: "smile" },
    { d: "M100.4 186a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M108.4 186a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M104.4 182a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M104.4 190a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M105.4 186a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", fill: "smile" },
    { d: "M120.4 172a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M128.4 172a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M124.4 168a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M124.4 176a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M125.4 172a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", fill: "smile" },
    { d: "M40.4 196a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M48.4 196a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M44.4 192a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M44.4 200a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M45.4 196a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", fill: "smile" },
    { d: "M88.4 196a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M96.4 196a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M92.4 192a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M92.4 200a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M93.4 196a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", fill: "smile" },
    { d: "M116.4 194a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M124.4 194a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M120.4 190a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M120.4 198a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "paper" },
    { d: "M121.4 194a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z", fill: "smile" },
    {
      d: "M79 104H81A13 13 0 0 1 94 117V127A13 13 0 0 1 81 140H79A13 13 0 0 1 66 127V117A13 13 0 0 1 79 104Z",
      fill: "skin-ibu-shade",
    },
    {
      d: "M60 136L60.04 136.1M64.57 142.61L64.64 142.68M71.55 146.61L71.64 146.65M79.49 148L79.59 148M87.5 146.92L87.6 146.89M94.65 143.27L94.75 143.19M99.61 136.94L99.65 136.85",
      stroke: { color: "paper", width: 5, cap: "round", join: "round" },
    },
  ],
};

const pantaiHead: Drawing = {
  box: [29, 31, 102, 86],
  pivot: [80, 114],
  paths: [
    { d: "M29 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-ibu" },
    { d: "M115 78a8 11 0 1 0 16 0a8 11 0 1 0 -16 0Z", fill: "skin-ibu-shade" },
    { d: "M38 74a42 43 0 1 0 84 0a42 43 0 1 0 -84 0Z", fill: "skin-ibu" },
    {
      d: "M94.6 33.1C122 41.8 129 92 98.9 112.700C127 107.500 125.4 34 94.6 33.1Z",
      fill: "skin-ibu-shade",
    },
    { d: "M42.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.7] },
    { d: "M100.5 92a8.5 5.5 0 1 0 17 0a8.5 5.5 0 1 0 -17 0Z", fill: ["face-blush", 0.7] },
    {
      d: "M57 71L52 67M103 71L108 67",
      stroke: { color: "face-eye", width: 3, cap: "round", join: "round" },
    },
  ],
};

const pantaiCover: Drawing = {
  box: [-22, -14, 204, 120],
  pivot: [80, 114],
  paths: [
    { d: "M30 99a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z", fill: "gold" },
    { d: "M33.4 99a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "rambut" },
    { d: "M116 99a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z", fill: "gold-shade" },
    { d: "M119.4 99a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z", fill: "rambut-shade" },
    {
      d: "M36 66C34 50 44 40 56 40H104C116 40 126 50 124 66C116 54 104 50 92 52C74 56 48 52 36 66Z",
      fill: "rambut",
    },
    { d: "M-22 42a102 22 0 1 0 204 0a102 22 0 1 0 -204 0Z", fill: "jerami-shade" },
    { d: "M-22 38a102 21 0 1 0 204 0a102 21 0 1 0 -204 0Z", fill: "jerami" },
    { d: "M36 36C34 6 50 -14 80 -14S126 6 124 36C112 46 48 46 36 36Z", fill: "jerami" },
    {
      d: "M98 -11C118 -4 126 14 124 36C119 40 111 42.500 102 44C112 26 110 4 98 -11Z",
      fill: "jerami-shade",
    },
    { d: "M35 24C58 34 102 34 125 24V37C104 47 56 47 35 37Z", fill: "tomato" },
    {
      d: "M114 28.500L125 24V37C119 40 111 42.500 103 43.800C108 39 112 34 114 28.500Z",
      fill: "tomato-shade",
    },
    {
      d: "M-8 40C10 50 40 54 70 55M52 -4C60 -9 72 -10 80 -9",
      stroke: { color: ["paper", 0.6], width: 3, cap: "round", join: "round" },
    },
    {
      d: "M46 15L76 15L76 25C76 33 70 37 61 37S46 33 46 25ZM84 15L114 15L114 25C114 33 108 37 99 37S84 33 84 25Z",
      fill: "peci",
    },
    { d: "M74 18L86 18", stroke: { color: "peci", width: 5, cap: "round", join: "round" } },
    {
      d: "M52 21L58 19M90 21L96 19",
      stroke: { color: ["paper", 0.8], width: 3, cap: "round", join: "round" },
    },
  ],
};

function person(
  skin: ColorName,
  skinShade: ColorName,
  shirt: ColorName,
  torso: Drawing,
  head: Drawing,
  cover: Drawing,
) {
  const colors = { "skin-ibu": skin, "skin-ibu-shade": skinShade, blue: shirt };
  const { restLeft, restRight, payArm, thumb, waveUpper, forearm } = regulars.ibu;
  return {
    torso,
    head,
    cover,
    restLeft: repainted(restLeft, colors),
    restRight: repainted(restRight, colors),
    payArm: repainted(payArm, colors),
    thumb: repainted(thumb, colors),
    waveUpper: repainted(waveUpper, colors),
    forearm: repainted(forearm, colors),
  };
}

export const minimarketCustomers = {
  satpam: person("skin-bapak", "skin-bapak-shade", "khaki", satpamTorso, satpamHead, satpamCover),
  dino: person("skin-kid", "skin-kid-shade", "dino", dinoTorso, dinoHead, dinoCover),
  lari: person("skin-ibu", "skin-ibu-shade", "lari", lariTorso, lariHead, lariCover),
  koper: person("skin-bapak", "skin-bapak-shade", "om", koperTorso, koperHead, koperCover),
  pantai: person("skin-ibu", "skin-ibu-shade", "pantai", pantaiTorso, pantaiHead, pantaiCover),
};

// Picking up the change: the arm that pays, with nothing in the hand.
const open = ({ payArm, thumb }: Record<"payArm" | "thumb", Drawing>): Drawing => ({
  ...payArm,
  paths: [...payArm.paths, ...thumb.paths],
});

export const takeMinimarket = {
  satpam: open(minimarketCustomers.satpam),
  dino: open(minimarketCustomers.dino),
  lari: open(minimarketCustomers.lari),
  koper: open(minimarketCustomers.koper),
  pantai: open(minimarketCustomers.pantai),
};
