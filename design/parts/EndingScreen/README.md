# EndingScreen

The end of the story: twelve lines on five pictures, then the logo. The words are scene 9 of [the game story](../../../docs/game-story.md).

- It plays the first time the player passes 6-4, even with one star. If the player also earns the badge, BadgeScreen comes first. The gate "Pulang" on the map plays it again.
- The pictures are in the look of the village. [`storyending.py`](../../3d/warung-look-3/scripts/storyending.py) makes them for the game, as `scene-ending-1.webp` to `scene-ending-5.webp` in `apps/web/src/story`, with their shut eyes, so that everyone blinks. `ending-1.webp` to `ending-5.webp` here are the part that a phone shows, without the blinking.
- The photos of picture 2 show the four older shops as their badge pictures do, and the four branches as the game builds them. The shop in Jakarta has its sign, because the ending comes after 6-4.

| Picture | What it shows | Lines |
|---|---|---|
| 1. The bus home | Oyen, Bimo, Tala and Nenek in the windows | Bimo, Tala |
| 2. The first warung | Nenek, and a framed photo of every shop they built: the market stall, the bakery, the minimarket, the hypermarket and the four branches | Nenek, two lines |
| 3. Everyone comes | Every customer, with Mbak Ayu and Mas Bagus in front in everyday clothes, holding their wedding photo | A sign, Mbak Ayu |
| 4. The gift | Bimo and Tala in their new aprons, "Jagoan Laris Manis!", beside Nenek | Nenek, two lines |
| 5. The calculator | The calculator that broke in the opening, with a number on its screen | Bimo, Nenek, Tala, Nenek |

- There is one dot for each line. "Lanjut" goes to the next one. The last line has no "Lewati".
- The logo comes only after the last line. It appears slowly over picture 5, and the button is "Selesai". "Lewati" and "Selesai" both call `onDone`.
- The words of the new apron are three short rows, so a small phone can read them.
- In picture 3 every face is visible on both phone sizes. The front row stands on the ground, seen from head to shoes, and the three rows behind it on steps. The people in a row have free space between them, so no head touches the next one. Tall hats are in the back row, and nobody's face is behind the buttons or a bubble. In the game the sign stands at the top left, because in the middle it covers faces on a wide phone.
- `picture` is the first one to show, from 1 to 5. `line` picks a line instead, from 1 to 12, and 13 is the logo.
- `preview.html` shows every picture at 844 x 390, and picture 3 at 640 x 360 too. `preview.html?line=3&width=640&height=360` shows one screen alone.
