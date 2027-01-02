Laris Manis is a cashier game for children aged 7 to 10. It is played in landscape on a phone, in Indonesian. These rules cover World 1, the warung, World 2, the market stall, World 3, the bakery, World 4, the minimarket, World 5, the hypermarket, and World 6, the branches: the shift, giving change, multiplying and packing, scanning and two queues, discounts and rushes, percentages, full boxes and prices in shells, the profit report, the opening, choosing Bimo or Tala, the ending, and every screen around them. They also cover accounts and co-op for World 1, the guide in 1-1, and the tablet, the app icon and the link preview.

## The rules that never bend

1. **3D, in the look of the village.** The shop, the people and the goods are our own 3D models, with toon light and real shadows. Maps, stories and badges are pictures of the same models. See [the 3D look](3d/warung-look-3/README.md).
2. **Light comes from the upper left.** The right side of every shape is darker. Shadows on the counter fall slightly to the right and are soft.
3. **Things you read or tap have a dark outline.** Use `ink` at `outline` (3px). Characters, items and scenery have none.
4. **Colors get paler farther away.** `bush` is the strongest green, then `hill-near`, then `hill-far`, then the sky.
5. **Movements are small, and stop with reduced motion.** See Motion.
6. **Prices are plain numbers.** Write 12, never "Rp12", "12 ribu" or "12.000".
7. **A speech bubble sits close to the character who is speaking.** Its tail points at them.
8. **Customers hold money only when paying.** While asking, both hands rest on the counter. After paying, or after taking the change, the hand is empty and waves.
9. **Everything works on a 640 x 360 screen.** Design that size first, then widen it.

## Color

- `ink` is the only outline and text color. Use `paper` text on `red` and `blue`.
- `red` means "do this now" on a control, so only one red control is on screen at a time. On the map that is the next stage. Bags and awnings may also be red.
- `yellow` is for pause, the countdown, the badge edge and the line beside the number panel.
- `blue` is for places: the stage sign, a played stage, the part of the road already walked, and the open way to the next world.
- Each world has its own awning color: `red` for the warung, `tarp` green for the market, `pink` for the bakery, `purple` for the minimarket, `orange` for the hypermarket, batik brown `sogan` with a gold edge for the branches. The savings jar lid has the same color.
- A sale sign is `smile` with an `ink` outline. The half price mark, the percentage mark, the "Gratis" ribbon and the line through an old price are `red`.
- A price tag in shells is `sand` with a shell. Every other price tag is `paper`.
- When counting change, `block-1` is the total and `block-2` is the change. In a multiplication the rows take turns.
- Boxes are `box` pink with a `pink` ribbon. A full box turns `patience-good`.
- `star-empty` is a grey green, so an empty star stands out on the road and on `cream`.
- `cream` means Nenek or the game is speaking, so every board and dialog is cream. `paper` means someone else is speaking: a customer, Bimo or Tala.
- `answer-right` and `answer-wrong` fill the answer box. A wrong answer also gets a `red` border and a puzzled customer, so color is never the only sign.
- Use `block-1` to `block-5` in order, one color for each price.
- For text on the scene, put it on a sign, pill, tag or bubble. `ink` straight on `wood-front` or `shop-wall` is too weak.

## Bimo and Tala

They are cousins and the two players. Bimo is 8 and Tala is 9, so she is a little taller. Use the Cousin part, and Avatar for a small round face.

- Children tell them apart by hair first: spikes swept back for Bimo, one thick braid for Tala. This still works in grey. Never cover the spikes or the braid.
- Color comes second: a `corn` yellow shirt for Bimo and a `blue` one for Tala. An avatar has the color of the shirt behind the face, but Tala's is the lighter `tee`, so her braid stands out.
- Both wear the same `cream` apron with `red` scallops like the warung awning. It was a present from Nenek, so it never changes color. Only in the opening they have no apron yet, because she gives it to them in picture 4. In the ending she gives them a second one, red with cream edges, a scalloped hem and cream words that say "Jagoan Laris Manis!". It is only for the ending, from its fourth scene.
- Tala wears two hairpins at the side of her fringe, one red and one yellow.
- The child chooses one of them right after the opening. The chosen face is a button on every map, and opens ChoosePlayerScreen again.
- They are never sad. After a failed shift they are `determined`.
- In a crowd, keep every face visible, and leave free space between the people of a row. Put tall hats and props in the back row. Everyone stands on the ground or on a step, so nobody looks cut in half.

## Day and closing time

- Every screen is in daylight, with three exceptions. The first is the end of a failed shift. Then it is evening: the sky turns orange and everything under it purple, but for the warm light in the shop and at the street lamp, and the shop's blind comes down (the rolling door, the market's striped curtain, the bakery's pink blind, the grey shutter of the minimarket and the hypermarket, or the bamboo blind of the branches).
- The second is stage 4-4, the evening before a holiday. It is only half as dark as that evening, the lamps in the shop stay on, and paper flags hang up. The room stays bright, so it does not look like a failed shift.
- The third is stage 5-4, the midnight sale. The sky goes from `night-top` to `night-low`, with a moon and lit city windows. Colored bulbs hang under the awning, and a shop clock goes from 23.50 to 00.00. The shop stays fully bright. Only a failed shift makes a room dark. No other stage is at night.
- The evening of a failed shift says "the shop is closed", not "you lost". Nenek, Oyen, the buttons and the board keep their full colors.

## Shading art

- Give each large shape one base color and one shade color. The shade is a curved piece on the right edge, never a gradient.
- A shape without its own shade color gets `ink` at 14% on the right side.
- Only soft shadows use gradients.
- Under each item, put an ellipse that fades from `shade-goods` to nothing. It starts 8% in from the item's left edge and is a little wider than the item.
- Eyes of the small faces in drawn art, as on the badges, are `face-eye`.
- Thin lines inside art, such as those on money, use a darker shade of the same color, not `ink`.

## Type

Grandstander is the only typeface. The font file ships with this system, so the game never loads it from another website. The one exception is Google's sign-in button, which follows Google's branding rules: white, a 1px grey outline and the phone's own font.

- Numbers are the biggest thing on every part: `amount`, `key`, `price`, `answer`, `sum`.
- Words use `speech`, `hint`, `label`, `button`, `sign` and `dialog-title`. Interface text is never smaller than 16px. Only a word drawn on a product, such as "Kecap", may be smaller.
- Grandstander sits high in its line. Add the matching `nudge` above the text so it looks centered.
- Use sentence case. No all caps.

## Words

- Write short, spoken Indonesian: "Permisi, saya mau beli!", "Hmm, coba hitung lagi, ya."
- Nenek gives the next step, not a verdict: "Mulai dari 5. Tambah 4 jadi 9. Lalu tambah 3."
- Nenek talks like a grandmother at home, with everyday words: "Mau Nenek bantuin?", "Pas semua! Nenek bangga!", "Santai aja. Mulai dari angka terbesar, ya." She calls herself "Nenek" and never calls the child "Cu". "bantuin" and "aja" are only for her.
- Never say "salah" or "gagal". A lost shift ends with "Besok kita coba lagi!" and "Kurang 1 lagi untuk lulus."
- A total or change that was wrong on the first try is a "hitung ulang": "boleh 1 hitung ulang", "tanpa hitung ulang".
- For change, Nenek counts up: "Mulai dari 12. Hitung sampai 20." From a 50 she goes to the next ten first: "Mulai dari 36. Hitung ke 40, lalu ke 50." From a 100 she goes straight on from the next ten: "Mulai dari 64. Hitung ke 70, lalu ke 100."
- For a large sum, Nenek adds the tens first: "Mulai dari 42. Tambah 10 jadi 52. Lalu tambah 8."
- For a multiplication, Nenek skips: "Hitung lompat 3: 3, 6, 9, ... sampai 6 kali." On a small phone: "Lompat 3: 3, 6, 9, ... 6 kali, ya."
- In a multiplication the number of pieces comes first: 6 donuts at 3 are "6 × 3".
- A customer says how many pieces they want: "Buat murid saya, 6 donat." In the minimarket they name only the bundle: "Halo, Bos! Beli 2 susu, ya."
- A wrong tap on the price shelf is not a mistake: "Bukan yang itu. Cari yang sama, ya."
- With two queues the game asks "Siapa dulu?". A customer who leaves the other queue says "Maaf, lain kali saja, ya."
- A discount sign says "Setengah harga" or "Beli 2 gratis 1" in World 5, never "50%". World 6 uses "Diskon 10%", "Diskon 25%" and "Diskon 50%", and no other percentage.
- For a half price, Nenek halves the tens and then the ones: "Setengah 20 itu 10. Setengah 8 itu 4." For free items: "Yang gratis tidak dibayar. Hitung sisanya."
- For a sum in World 5, Nenek starts from the bigger number, whichever comes first.
- A rush has three announcements: "Sebentar lagi ramai!", "Serbu!" and "Fiuh, sepi lagi."
- For a percentage, Nenek uses halves: "Setengah 80 itu 40. Lalu setengah lagi." 10% is "dibagi 10". The amount taken off is "Potongan" and the price after it is "Harga baru".
- For boxes: "2 × 6 itu 12. Lalu kali 10." For shells: "Tiap 5 kerang jadi 1. Ada berapa kali 5?"
- For large sums in World 6, Nenek adds the hundreds, then the tens, then the ones.
- In World 6 a customer says the amount when paying: "Ini 450, ya."
- In the profit report, "Laku" is what the order sold for, "Modal" is what it cost, and "Untung" is the answer.
- Choosing a child asks "Kamu mau jadi siapa?". The button says "Pilih", then "Pilih Bimo" or "Pilih Tala". "Lihat cerita" shows a scene of the story again.
- One idea in each bubble. Aim for five words from a customer, and one line at 640 x 360.
- Buttons are one or two words: "Oke", "Hapus", "Lanjut", "Main lagi", "Coba lagi". The story titles on the card of "Lihat cerita" may be longer.
- "Laris manis!" is only for a shift with 3 stars. 1 star is "Lulus!" and 2 stars is "Hebat sekali!". "Laris manis!" stays the same in English.
- No emoji.
- For a problem, Nenek says what happened and what still works: "Internetnya putus. Main sendiri tetap bisa." Never show a code or a technical word.
- In co-op say "Main bareng", "kode" and "temanmu". Never say "kamar" for a room.
- Text for parents uses "Anda". Text for children uses "kamu".

## Layout

| Part | 640 x 360 | 844 x 390 |
|---|---|---|
| Number panel | 232 wide | 232 wide |
| Scene | 408 wide | 612 wide |
| Counter | 150 high: 106 top, 44 front | the same |
| Customer being served | 125 x 156, 48 from the left | 149 x 186, 66 from the left |
| Waiting customers | 85 x 106 | 101 x 126 |
| Customer bubble | 62 from the top, overlaps the customer's box by 6 | 100 from the top, overlaps by 14 |
| Patience bar | 72 wide | 90 wide |
| Three items | 86 wide, 6 apart | 96 wide, 28 apart |
| Five items | 56 wide, 2 apart, small tags | 86 wide, 8 apart |
| Money drawer | 400 x 88, 4 from the left | 462 x 88, 14 from the left |
| Change tray | 280 x 54, 10 from the left | 446 x 54, 22 from the left |
| Packing box | 280 x 56, 10 from the left | 446 x 56, 22 from the left |
| Bread trays | At most 84 x 82, 4 apart | At most 104 x 82, 4 apart |
| Wedding cake | 84 wide, 212 from the left | 104 wide, 318 from the left |
| Beside the wedding cake | One person waits, bubble 62 from the top | Two people wait, bubble 56 from the top |
| Conveyor belt | 286 x 52, 42 from the bottom | 458 x 52, 42 from the bottom |
| Scanner | 44 wide, 236 from the left | 48 wide, 404 from the left |
| Three belt items | From 4, 6 apart | From 34, 18 apart |
| Two belt items | From 4, 16 apart | From 34, 34 apart |
| Price shelf | 249 x 304, 150 from the left | 372 x 334, 219 from the left |
| Four waiting customers | Bubble 62 from the top | Bubble 56 from the top |
| Discounted item on the belt | 84 wide, items 7 apart | 84 wide, items 20 apart |
| Big item | 74 on the belt, 64 on the counter | 82 on both |
| Sale sign | 128 from the bottom | 135 from the bottom |
| Announcement | Two lines, 124 from the top | One line, 158 from the top |
| Souvenir box on the belt | 52, 42 or 38 for one, two or three boxes | 62, 50 or 44 |
| Percentage mark | 40, over the upper right corner of the item | the same |
| Sign in 6-4 | 226 wide, 174 from the left, 57 from the top | 258 wide, 236 from the left, 58 from the top |

- Where people stand, and so how large they are, is in the 3D places (`apps/web/src/village/*place*.ts`).
- Switch to the wide layout when the scene is more than 505px wide.
- Anything a player taps is at least `size-touch` (48px) on both sides. On a 640 x 360 screen a number key is 62 x 50.
- The number panel is always visible during a shift. Only a dialog covers it.
- When Nenek helps, she walks up at the right of the scene. The waiting customers stay.
- Bimo and Tala are never in a solo shift. The player is one of them, behind the counter.
- The money drawer slides out of the counter in the scene, so the number panel stays visible. While it is open, the customer's hands are behind the counter and the bag stands beside them.
- While packing, the box lies where the change tray goes and the trays lie where the drawer goes. The patience bar moves up to stay above the box.
- The change tray never shows a sum. The register never adds anything up, and the scanner shows only the price of one piece.
- With two queues, the front customer of each has a patience bar. When the player chooses, both stand at the counter at full size, and the whole person can be tapped.
- The price shelf covers part of the scene and never the number panel or the clock.
- A big item does not go in the bag. After the total it stands on the counter, beside the customer.
- When a customer pays with several notes, they hold them in a fan and one tap takes them all.
- A scan covers a whole group of the same item, with its boxes and its loose pieces.
- Stack parts with the `layer` tokens.

### Screens around the shift

| Part | 640 x 360 | 844 x 390 |
|---|---|---|
| Counter showing | 92 high | 96 high |
| Board | 344 wide, 20 from the left | 420 wide, 44 from the left |
| Top of the board | 84 on results, 58 on failed | 84 and 66 |
| Stars on the board | 76, 96, 76 | 82, 104, 82 |
| Nenek | 116 wide, or 106 cheering | 150 wide, or 142 cheering |
| Savings jar | 76 wide | 84 wide |
| Stage on the map | 84 x 96 | the same |
| Bimo or Tala on the map | 50 x 89, to the left of the stage | the same |
| Avatar | 48 round, 32 at the smallest | the same, or 72 |
| Face button on the map | 48 round, left of the settings | the same |
| Card for one child | 186 x 214, 26 apart, 66 from the top | 214 x 236, 36 apart, 74 from the top |
| Bimo and Tala in the opening | 86 on the road, 108 to 112 at the counter | 96 and 138 |
| Nenek in the opening | 140 to 142 | 172 |
| Stage card, pause, settings, help, story card | 520, 612, 480, 548 and 560 wide. The story card with more than 10 scenes: 624 wide, in three columns | the same |

- ProfitReportScreen keeps the number panel, so it looks like the shift: the board at the left, Nenek at the right, and no clock.
- The board hangs at the left, Nenek stands at the right with her bubble between them, and the buttons lie on the counter under the board.
- The quieter button is at the left of the red one. The questions about stars and about deleting the account, on the account card, are the exception: the red button, which removes nothing, comes first.
- In the opening the buttons stay at the bottom right in every picture.
- Oyen, the jar and the buttons stand on the counter. Nothing else does.
- Portrait has one screen, TurnPhoneScreen. The game itself is landscape only.

### Accounts and co-op

- A friend is a FriendPic, one of eight things on `sky-low` in a circle, with a nickname. Avatar is only for Bimo and Tala.
- In a station the friend is always at the top left, below the pause button, in a FriendPill. A quick message appears just below it.
- The items station shows the quick messages in the panel, because World 1 needs no number pad there. The money station keeps the number pad and opens the messages with a speech button.
- A price arrives on a PriceSlip on the counter, with a `blue` bar for its 3 seconds. The receipt counts the prices and never repeats them.
- A sent price has a green circle with an arrow at the corner of its tag.
- The screen for parents, **Untuk orang tua**, is a cream card on `shade-scrim`, as messages and pauses are. Opened from the settings, it takes their place, with an arrow back to them on the left. One card never lies over another, apart from a message of Nenek's that needs an answer.
- The gate to a world that is not built yet is a cream SoonGate.

### Tablet

- Use the 640 wide layout and draw it larger until it fills the width. At 1024 x 768 that is 1.6 times.
- Anchor the scene to the counter. Put the extra height in the sky, and up to 20px in the counter.
- Customers, items and Oyen keep the size they have on a phone. The rule "screen height minus 204" is only for screens up to 390 high.

## Outlines, edges and corners

- Outlines are 3px. A dialog has 4px.
- The number panel is dark, so it already outlines what sits on it. The white keys and the receipt have no border there.
- Keys have a 4px lower edge in a darker color and move down 3px when pressed. Red buttons outside the panel have the same edge inside their outline, and so do the quieter button and the map stages.
- Corners grow with size: 8px for tags, 12px for keys, 14px for buttons, 18px for bubbles, 20px for dialogs.
- Keyboard focus is a solid 3px ring with a 3px gap. It is `ink` in the scene and in dialogs, and `yellow` on the panel.

## Motion

| Movement | Size | Time |
|---|---|---|
| Breathing | 1.4% taller | 3.2s, repeats |
| Blinking | Eyes close for a moment | 4.6s, repeats |
| Oyen's tail | 7 degrees each way, along the counter | 2.4s, repeats |
| Hanging sachets | 1.6 degrees each way | 4s, repeats |
| Waving | 7 degrees left, 12 right | 0.7s, repeats |
| Tap hand | 8px | 1s, repeats |
| Item pressed | 5px up | 0.12s |
| Price appears | From 70% to 112%, then 100% | 0.28s |
| Money held out | 26px | 0.3s, fast start |
| Money taken | 80px | 0.35s, fast start |
| Money drawer opens | Its own height | 0.3s, fast start |
| Coin lands in the tray | 46px up | 0.24s, fast start |
| Item slides to the scanner and back | The distance to the scanner | 0.28s each way |
| New items arrive on the belt | 300px from the left | 0.5s, fast start |
| Price shelf opens | 60% of its width, from the right | 0.3s, fast start |
| Cake tier lands | 46px down | 0.4s, fast start |
| Bread lands in the box | 46px up | 0.24s, fast start |
| A tray that does not fit | 34px up and back | 0.42s |
| An announcement or "Gratis" ribbon appears | From 70%, and fades in | 0.28s, fast start |
| A crowd arrives in a rush | 220px from the right | 0.6s, fast start |
| A cloth falls from the sign in 6-4 | 70px down, 8 degrees, and fades out | 0.7s |
| Hanging board swings | 0.6 degrees each way | 5s, repeats |
| Stars and badges appear | As the price, 0.22s apart | 0.28s |
| Switch | 36px | 0.15s |
| Phone turns | 90 degrees, then rests | 3.6s, repeats |
| Countdown | One number at a time | 0.8s each |

- Start each character's breathing at a different moment, so they do not move together. In a group, that includes Bimo and Tala.
- With reduced motion, everything above stops. The game must still make sense from still pictures. A tray that does not fit gets an ink outline for 0.7s instead.
- Nothing flashes or shakes, including after a wrong answer.

## Icons

Pause, bag, clock and the tap hand belong to the shift. Settings, back, close, map, again, lock, sound, music, language and no timer and the house for the way home belong to the screens around it. They are filled shapes or thick round lines in `ink`, inside an outlined button, pill or row. Only the line through the clock is red.

## Logo

Two painted signs, one above the other. Nothing holds them: no ropes and no swing. The drawing is `packages/art/src/logo.ts`. At the title, the subtitle is as wide as the two signs together. Under it, in the middle, **Main** stands over **Masuk**, both as wide as each other.

## Known limits

- The receipt fits every sum in the game. Five prices fit when only one has two digits. The sums of World 6 need `label`, which puts the dots under the word.
- On a small phone, Nenek's counting blocks fit prices up to 10, and change from a note up to 20. Change from a 50 or a 100 uses JumpLine, and a multiplication uses MultiplyBlocks.
- A small tag fits two digits. Three digits need the 70px tag.
- The maps, stage cards, badges and jars are drawn for all six worlds.
- Money has values up to 100. A larger payment is up to five notes. The drawer stops at 20, because change is at most 49.
- In 4-4 on a small phone, the speech bubble often covers the "Besok libur!" sign.
- In 5-4 the speech bubble covers part of the "Obral malam!" sign, and the sign is left out on a small phone and when a crowd waits.
- A bundle has at most five pieces in World 4 and six in World 5. An order has at most seven. In World 6, 10 pieces go in a box, with at most three boxes and five loose pieces.
- HalfBlocks fits even numbers up to 48. World 6 uses PercentBar.
- On a small phone, JumpLine fits three numbers of three digits. With four, use StepList.
- The co-op stations are drawn for World 1 only. Giving change, scanning, two queues, discounts and the profit report in co-op have no style yet.
- The screens for accounts, co-op and the World 1 additions have fixed content. The smaller parts, such as MessageCard and PriceSlip, take their own.
- The guide is drawn only for 1-1.
- The far away people in the opening have no faces. Do not use them close up.
- Bimo and Tala have no poses yet for the co-op jobs, such as scanning or giving change.
- There is only Indonesian text. The first version hides the language choice, and SettingsScreen shows the settings without it. English words may be longer, so check the board, the stage card and the settings when it is added.

## Using it in the game

The game takes its values from `tokens.json`, through `apps/web/src/ui/tokens.css`. The rules for the parts of the screen are in `apps/web/src/ui/parts.css`.
