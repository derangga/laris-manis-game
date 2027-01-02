# Laris Manis: design system

The decisions behind the screens, and why they were made. The values and rules are in [`design/`](../design/README.md), and the look of the 3D models is in [its own handoff](../design/3d/warung-look-3/README.md).

The screens were first approved as a flat 2D mockup, a [private artifact](https://claude.ai/artifact/AB8btVa5Hz1VAEA56ev4yQ). The game is 3D now, so the mockup counts only for places, words and the order of steps. The names in `code style` below are its parts. The screens for accounts and co-op are in [another one](https://claude.ai/artifact/Jk1WTBoA9wi5sBPGwkpP9v), and they are not built yet. Sign-in comes first, and the co-op screens wait.

## Decisions from the World 1 screens

Approved on 23 December 2026. The first three are also in the [system design](system-design.md).

- The savings jar holds one coin for each star in World 1, up to 12. It stays as full after a failed shift.
- The countdown plays after every pause, not only after turning the phone back.
- Nenek's no-timer help is a normal shift without a timer. It can earn stars.
- No-timer mode works right away, also in the middle of a shift.
- A total that was wrong on the first try is called "hitung ulang".
- Oyen marked the player's place on the map until Bimo and Tala were drawn. Now the chosen child does.

## Decisions from the World 2 screens

Approved on 23 December 2026. The rules for giving change are in the [system design](system-design.md).

- Money shows its number from World 2, because the player has to choose the right coins. World 1 notes only say "Rp".
- The drawer slides out of the counter, and the number pad stays visible.
- The change tray never shows a sum.
- Wrong change counts as a "hitung ulang", the same as a wrong total.
- Each world has its own awning color. The savings jar lid has the same color: red for the warung, green for the market.
- A new customer gets their own shape, such as a hat or hair. Never recolor an old one.
- The three regulars stay, and take turns with the five new customers. Five different people stand in the boss queue.
- The market gate on the World 1 map shows 6 stars until the player has them. Then it says "Lulus 1-4 dulu" until 1-4 is passed. After that it is a blue "Pasar" button that opens the World 2 map.
- The bakery gate on the World 2 map also shows 6 stars first. Then it says "Lulus 2-4 dulu" until 2-4 is passed. After that it is a blue "Toko Roti" button that opens the World 3 map.

## Decisions from the World 3 screens

Approved on 23 December 2026. The rules for multiplying and packing are in the [system design](system-design.md).

- The awning and the jar lid are strawberry pink.
- The receipt shows the number of pieces first: "6 × 3 =". Before the player taps the tray it shows "6 × ? =".
- Three small dots on the receipt show how many sums an order has, and which one is next.
- The box has two groups of five places, so children can see how many are missing.
- The box closes by itself at 10. Hapus takes back the last tray.
- Each new customer comes first in their own stage, with a small yellow name sign. The sign is there only the first time. It is on the customer's chest, beside the patience bar. Until 30 December 2026 it was on the bubble, where it read as the name of Nenek or of someone in the queue.
- One order fills the counter at a time, and the money drawer keeps five slots.
- In the wedding stage, customers use short names for the items: "sus", "cokelat" and "roti".
- On a small phone, only one person waits behind the customer in the wedding stage, so the cake has room.
- The minimarket gate on the World 3 map shows 6 stars first. Then it says "Lulus 3-4 dulu" until 3-4 is passed. After that it is a blue "Minimarket" button that opens the World 4 map.

## Decisions from the World 4 screens

Approved on 23 December 2026. The rules for scanning, two queues and missing prices are in the [system design](system-design.md).

- The awning and the jar lid are purple.
- A scanned item slides over the scanner and back, so its price tag stays under it.
- A bundle shows the price of one piece, with a small picture of that piece beside the number.
- The customer names only the bundle, such as "Siap! Beli 2 susu!".
- The front customer of the other queue has a small patience bar. When the player chooses who is next, both people stand at the counter at full size, and the receipt asks "Siapa dulu?".
- The price shelf covers part of the scene, but never the number pad or the clock.
- Stage 4-4 has a sunset outside, lamps that stay on, paper flags and the sign "Besok libur!". A failed 4-4 still closes the shutter and gets dark, like every other stage.
- Om Koper has grey side-swept hair, a goatee, a camera around his neck and an orange suitcase. He has no neck pillow.
- Mbak Ayu and Mas Bagus wear wedding clothes, so they do not come back in World 4. The other eleven older customers do.
- The hypermarket gate on the World 4 map shows 6 stars first. Then it says "Lulus 4-4 dulu" until 4-4 is passed. After that it is a blue "Hypermarket" button that opens the World 5 map.
- On a small phone, the speech bubble often covers the "Besok libur!" sign.

## Decisions from the World 5 screens

Approved on 24 December 2026. The rules for discounts, rushes and big payments are in the [system design](system-design.md).

- The awning and the jar lid are orange.
- The scanner shows the old price. Once the half price is right, the tag keeps the old price, crossed out, beside the new one.
- A half price is written "20 : 2 =", with the division sign from Indonesian schools. The screens never say "50%".
- The free pieces get a red "Gratis" ribbon after the player types how many pieces to pay for, or earlier while Nenek guides or helps.
- A lightning mark beside the patience bar shows a customer in a rush.
- Big items are about 1.4 times larger. After the total they stand on the counter beside the customer, not in the bag.
- A customer who pays 150 or 200 holds two notes. One tap takes both.
- Stage 5-4 is at night, with a moon, city lights, colored bulbs and a shop clock from 23.50 to 00.00. The shop stays fully bright, because only a failed shift makes a room dark. 4-4 and 5-4 are the only shifts that are not in daylight.
- Si Kembar are two separate children, a boy and a girl, and each has two hands. Their patience bar sits a little higher, so it does not cover their arms.
- Bang Kuat has his own thick arms and large fists, in every pose.
- Mbak Ayu and Mas Bagus do not come back in World 5 either. All other older customers do.
- The branches gate on the World 5 map says "Cabang", and the building is a bus station. It shows 6 stars first, then "Lulus 5-4 dulu" until 5-4 is passed, and after that it is a blue "Cabang" button that opens the World 6 map.
- On a small phone, and when a crowd waits, the signs "Baru buka!" and "Obral malam!" are left out, because the speech bubble needs the room.

## Decisions from the World 6 screens

Approved on 24 December 2026. The rules for percentages, boxes, shells, payments and the profit report are in the [system design](system-design.md).

- The awning and the jar lid are batik brown, with a gold edge on the awning.
- All four branches are the same shop. The window, the shelves, the floor and what hangs in the shop belong to the city.
- The amount that comes off is called "Potongan", and the price after it "Harga baru".
- A price tag in shells is the color of sand. Every other tag stays white.
- The customer says the amount when paying, because five notes in a fan are hard to count.
- Pak Dalang has no mouse deer. The puppet on its stick, with a yellow bubble of its own, was removed on 30 December 2026: it shook when he waved, and there were too many bubbles. The mockups still draw it.
- Stage 6-4 has the sign "Laris Manis Jakarta" under three cloths. One falls for each customer served.
- All World 6 shifts are in daylight. A failed shift lowers a bamboo blind and gets dark, like every other stage.
- The profit report keeps the number pad, so it feels like the shift, but it has no clock.
- Each stage on the World 6 map has the name of its city. The gate is called "Pulang". It says "Lulus 6-4 dulu" until 6-4 is passed. After that it is a blue button that plays the ending again.
- The World 6 map is four districts on one land since 30 December 2026: tea hills and a house for Bandung, a joglo before the volcano for Yogyakarta, a beach with the split gate for Bali, and a paved square with Monas for Jakarta. Each has one or two large landmarks, models with their own shadow, and one customer. The flat window shapes, the train, the horse cart and the lamps are not on it any more. The mockup still shows them.
- On all six maps the child has a shadow on the ground, away from the sun of the picture. It lies under the buttons, so it covers no number and no star.
- The road on the World 6 map ends behind trees, with only the red roof of the first warung in view. There is no name, window, Nenek, light or sign, so the map is the same before and after the ending and does not give away its surprise. The mockup shows the warung open, which counts for the place only. The sign "Laris Manis Jakarta" is not on the map either.
- The ending changed later, when Bimo and Tala were added. See the next section.

## Decisions from Bimo and Tala

Approved on 24 December 2026.

- They are cousins. Bimo is 8 and Tala is 9, so she is a little taller.
- Children tell them apart by hair first: spikes swept back for Bimo, one thick braid for Tala. This also works without color. Shirt color comes second: yellow for Bimo, blue for Tala.
- They wear the same cream apron with red scallops, a present from Nenek.
- The moods are calm, happy, thinking and determined. They are never sad.
- The poses are resting, waving, cheering, their own pose, and the whole body for the map. In his own pose Bimo rushes with a bag. In hers Tala writes in her notebook.
- They are not in a solo shift, because the player is one of them.
- The chosen child replaces Oyen on all six maps. Oyen still packs the bags.
- On the World 6 map, and at stage 2-1, the child stands lower, so the city names and Nenek stay visible.
- The face in an avatar has the color of the shirt behind it. Tala's is a lighter blue than her shirt, so her braid stands out.
- The ending has five scenes, one for each picture of scene 9 in [the game story](game-story.md): the bus home, the warung with a photo of every shop, every customer, the new aprons, and the repaired calculator. It has one dot for each of its twelve lines, and the logo comes only after the last one.
- The ending is in the look of the village, as every scene before it. Its pictures are made by `storyending.py`.
- In ending 1 they ride in the bus. Ending 3 has only the customers, so that every face fits. In endings 4 and 5 they wear the new aprons.
- The new apron is red with cream edges, a scalloped hem like the awning, and cream words, "Jagoan Laris Manis!", and is only for the ending. The old cream apron never changes color.
- In ending 3 every customer's face is visible, and everyone stands on the ground or on a step, in four rows with free space between the people of a row. The short ones are in front, seen from head to shoes. Tall hats and hair are in the back row. Mbak Ayu and Mas Bagus stand in front, close together in everyday clothes, and each holds one side of their wedding photo with the outer hand.
- The calculator of ending 5 is the one that broke in the opening, with a number on its screen instead of the sad face.
- Nenek no longer points at her head, because the gesture was easy to misread, and the star beside it is gone.

## Decisions from the opening and choosing

Approved on 24 December 2026. The text of the opening is in [the game story](game-story.md).

- The opening has the same dots, "Lewati" and "Lanjut" as the ending. The buttons stay at the bottom right for every line. The last line has only "Lanjut".
- The opening is the first scene of one story screen, `StoryScreen`, which also plays the later scenes. A scene is a list of lines. Each line has its words, its picture, who speaks (or nobody, for a sign) and the place of its sign or bubble. There is one dot for each line, not for each picture, and a screen reader hears "Bagian 2 dari 6" for any count.
- In a scene, Nenek's bubble is cream and every other speaker's is white. The tail points right for Nenek and left for the others, and a line can turn it the other way.
- Bimo and Tala have no aprons in the opening, because Nenek gives them the aprons in picture 4.
- A thought bubble shows Nenek's sum. She never taps her head, for the same reason as in the ending.
- The dead calculator is the one from the ending, with a sad face on its screen.
- The queue has only the three regulars, so the customers of later worlds stay new. Five small people without faces stand far away.
- Nobody buys the candy. It is only in the thought bubble.
- On the choosing screen nobody is chosen at first, and "Pilih" is dark green and off. After a tap it is red and says "Pilih Bimo" or "Pilih Tala".
- The chosen child cheers. The card gets a yellow edge, a yellow name and a green check. The other child stays calm and in full color.
- The face button is to the left of the settings on all six maps. The star count moved left to make room. Nothing else on the approved screens changed.
- Opened from a map, the choosing screen also has a back button, which keeps the old choice, and "Lihat cerita", which plays the opening again.

### The opening in six lines, not yet approved

- The opening has six lines on four pictures. Bimo and Tala offer their help before Nenek gives the aprons.
- Bimo and Tala walk in during the first line and stand there at the second one.
- The thought bubble with Nenek's sum shows only with her own line, not with Bimo's.

## Decisions about sign-in

Made on 31 December 2026. The rules are in the [system design](system-design.md), section 5. Where `AccountScreen` differs, these count.

- A parent signs in with Google, from the title or from the settings. The button on the title is small, next to **Main** but quieter. One short line on the title links to the terms and the privacy page.
- In the settings, **Untuk orang tua** has sign-in, the terms and the privacy page. After sign-in it shows the email, **Keluar** and **Hapus akun**.
- At the top that card has what there is to do: the sign-in button, as wide as the text above it, or the email with **Keluar** beside it. Under a thin line at the foot are the links to the terms and the privacy page, as underlined words like on the title.
- One account has one save. There is no nickname, no picture and no "who is playing".
- After sign-in comes the consent screen. The question about the stars, with the number on each side, comes only when the system design asks for it.
- On that question, on the one before removing, and on the two of deleting the account, the button that removes nothing is the big one and comes first. The button that removes, or goes on towards it, is quieter and comes after it, unlike the other screens, where the quieter one is at the left.
- **Hapus akun** is underlined words, not a button, so that nothing draws the eye to it. It is at the right of the foot of the card, in the row of the answers on the consent screen, and in the row of the title on the question about the stars.

## Accounts, co-op and World 1 additions

Approved on 24 December 2026. Each one is at 844 x 390 and 640 x 360, unless the table says otherwise.

| Part | Screens |
|---|---|
| `GuideScreen` | The guide in 1-1, steps 1, 3 and 5 |
| `SoonMapScreen` | The World 1 map with "Segera buka" |
| `MessageScreen` | Three messages: stars cannot be saved, no internet, rest |
| `SettingsScreen` | The settings without a language choice |
| `TabletShiftScreen`, `AppIcon`, `LinkPreview` | 1024 x 768, 512 x 512 and 1200 x 630 |
| `AccountScreen` | Sign-in, consent, joining stars from the device, the parent account. Who is playing, making a profile and deleting a child wait for co-op. |
| `TogetherScreen` | Co-op, waits. Title with "Gabung", stage card with "Main bareng", sharing the code, typing a code, letting a friend in, waiting, choosing a job, the result |
| `ItemsStationScreen` | Co-op, waits. Working, friend away, Oyen takes over, pause, leaving |
| `MoneyStationScreen` | Co-op, waits. A price arrives, quick messages |

The smaller parts are `FriendPic`, `FriendPill`, `MessageCard`, `QuickMessages`, `PriceSlip`, `CodeTile` and `SoonGate`. The screens have fixed content, so use them as pictures to build from.

- Every message uses the same card: Nenek at the left, one or two short sentences, and at most two buttons. The other messages in the [system design](system-design.md) use it too.
- In co-op, which waits, an avatar is a round picture on `sky-low` with an `ink` outline. The friend's avatar and name are always at the top left of a station.
- The items station has no number pad in World 1. The panel shows what was sent and the six quick messages. From World 3 the number pad comes back when a price must be worked out, and the messages move behind the speech button.
- The money station shows an arriving price on a large slip on the counter, with a blue bar for its 3 seconds. The receipt says how many prices have come, but never repeats them.
- The code uses 29 characters: 2 to 9, and the letters without I, L, O, S and Z.
- Google has its own rules for the look of a sign-in button. Replace the red button with the official one when building.
- On a tablet the scene is anchored to the counter. Customers keep their phone size and never grow with the height.

## Art rules

- 3D models of our own, in the look of the village. Maps, stories and badges are pictures of them.
- Light comes from the upper left, with soft shadows.
- Things you read or tap have a dark outline. Characters, items and scenery do not.
- Colors get paler farther away.
- Movements are small, and stop when the phone is set to reduce motion.
- Prices are plain numbers with no unit.
- Speech bubbles sit close to the character who is speaking.
- Customers hold money only when paying.
- Everything works on a 640 x 360 phone screen.

## Not covered yet

None of these blocks World 1.

- English text on the screens
- The co-op stations of Worlds 2 to 6: giving change, scanning, two queues, discounts and the profit report
- The guide for new steps in Worlds 2 to 6 is not drawn yet. Its lines are in the [system design](system-design.md#guides-in-worlds-2-to-6).
- What the gold star gives: funny hats and shop decorations
- Laptop sizes
