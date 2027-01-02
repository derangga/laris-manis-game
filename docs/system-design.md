# Laris Manis: system design

Draft 19, 1 January 2027. Read [the tech stack](tech-stack.md) first. Tables and queries are in [the database design](database-design.md). To run the game, see [local development](local-development.md). The co-op rules in section 6 are checked with TLA+, see [formal verification](formal-verification.md).

## 1. The system in short

The game rules live in one package, `packages/game`. Solo play runs those rules in the browser and needs no server. Co-op runs the same rules in a Room on Cloudflare, and the Room has the final word.

| Part | Job | Needed for |
|---|---|---|
| Web client | Screens, drawing, sound, input | Everything |
| `packages/game` | Customers, prices, answers, stars, open stages | Everything |
| `packages/protocol` | The contract between client and Worker: routes, errors, room messages. See section 9. | Accounts and co-op |
| Browser storage | Solo progress, settings and the chosen child | Everything |
| Worker | Serves files, sign-in, API, passes sockets to the Room | Accounts and co-op |
| Room (Durable Object) | One co-op session for two players | Co-op |
| D1 | Parents, sessions, profiles, progress | Accounts and co-op |

If the server is down, children can still play solo, because a service worker keeps the game's files on the device after the first visit. See section 4.

The solo game is built. Sign-in and the cloud save come next (section 5): a parent signs in and agrees to the consent text, and the game then keeps the stars in the account. Co-op (section 6) comes later.

### How to read the call graphs

Each step starts with `->`. Steps inside it are indented. `R:` is what a step needs. `E:` is how it can fail and what we do about it:

- retry: the problem is temporary, so try again
- escape: return something else useful, such as a clear message
- die: our own code is wrong, so stop and log it

The graphs shorten error names. `StageLocked` in a graph is `StageLockedError` in the code.

### Name and copy

"Laris manis" is what people say when everything sells out fast.

| Where | Text |
|---|---|
| Title | Laris Manis |
| Subtitle, on the title screen and posters | Bantu Nenek, jadi Jagoan Warung! |
| Tagline, for social media | Seru-Seruan Jaga Warung! |
| Link preview | Bantu Nenek jaga warung sambil belajar berhitung. |
| Search description | Game berhitung untuk anak 7 sampai 10 tahun. Bantu Nenek jaga warung sambil berlatih penjumlahan, kembalian, perkalian, dan diskon. Tanpa iklan. |

The first version is only in Indonesian, and the settings show no language choice. English is written after the World 1 test, and then players can switch in the settings. All text lives in language files, so adding English does not change the game code. "Laris manis!", the badge names and the character names stay the same in both languages.

## 2. Shapes

IDs are branded types, so one kind of ID cannot be used as another.

| Shape | What it is |
|---|---|
| `ParentId`, `ProfileId` | Random UUIDs |
| `ShiftId` | A random ID with the prefix `sh_`, with co-op |
| `RoomCode` | 6 characters from 29 that are easy to tell apart. Also the Room's name. |
| `StageId` | World and stage, such as `1-3` |
| `Money` | An amount of game money. A small whole number, 0 or more, with no unit. |
| `Seat` | `items` or `money` |
| `Customer` | Items, prices, payment, patience deadline, progress, misses for each sum and for the change. In World 3 also the trays, the boxes and the packing misses. From World 4 also which items are scanned. In World 4 also which price is missing, and the wrong taps on the shelf. In World 5 also the discount, `half` or `free`, and whether the customer is part of a rush. In World 6 also the percentage of an item, which items are in boxes, and which price is in shells. |
| `Line` | One sum of an order. In World 3: pieces × price, or the last sum that adds two lines. In World 4: pieces × price first, then the last answer + the next price. In World 5: price : 2, or the pieces to pay for and then those pieces × price, and after that the last answer + the next price. In World 6: the part that comes off, the new price, shells : 5, full boxes × price, loose pieces × price, and running totals. |
| `Shift` | Everything about one stage being played: mode, customers, misses, clock. In 4-3 and 4-4 also the two queues. In 5-3 also the state of the rush: before, now or over. In World 6 also the largest counted total, the misses on the profit and whether it is solved. |
| `Report` | World 6 only. What the largest order sold for, its cost, the profit, the misses on the profit, and whether it is solved. |
| `Action` | One finished thing a player did |
| `Outcome` | Customers served, wrong first tries for totals and change together, stars, gold star |
| `Progress` | Best stars and gold star for each stage of one player |
| `Player` | `bimo` or `tala`, the child that the player chose. Only the screens use it. `packages/game` does not know it. |

Solo has one player who holds both seats. This keeps the rules the same in both modes.

## 3. Game rules

There are 6 worlds with 4 stages each, and all of them are built. A stage adds one new thing. The fourth is a boss shift that combines everything from its world and may add one surprise. Prices are new on every replay, except in the bakery, where each price is fixed and the number of pieces is random.

### Functions

```ts
start(stage: StageId, options: ShiftOptions, seed: number, now: number): Shift
stopTimer(shift: Shift, now: number): Shift
apply(shift: Shift, seat: Seat, action: Action, now: number): Result<Step, Rejected>
expire(shift: Shift, now: number): Step
nextDeadline(shift: Shift): number | null
pause(shift: Shift, now: number): Shift
resume(shift: Shift, now: number): Shift
giveSeatToOyen(shift: Shift, seat: Seat, now: number): Shift
outcome(shift: Shift): Outcome
reportOf(shift: Shift): Report | undefined                  // World 6
openStages(progress: Progress): ReadonlyArray<SavedStageId>  // of every world that is built
merge(a: Progress, b: Progress): Progress
```

```ts
type ShiftOptions = {
	players: "solo" | "coop"
	timer: boolean      // false: no patience and no shift clock
	patient: boolean    // Nenek's help: patience and shift length x 1.5, rounded up
	guided: boolean     // solo only: time stands still for the first customer
}
```

These functions are plain TypeScript. They never read the clock, use `Math.random()`, save data or draw anything. The rules that only one later world needs load with that world, such as the drawing of the bakery's orders in `bread.ts`.

- `stopTimer()` removes every patience and shift deadline from a running shift. The shift then ends after the target plus two customers. If that many have already come, the current customer is the last. There is no function that starts the timer again: the setting works from the next shift.
- The client sets `guided` when the stage teaches something new and the player has no star on it. [Learning a new step](#learning-a-new-step) lists these stages. While the guided customer is there, only their own actions move the shift. Deadlines start when they leave.
- The tap hand and Nenek's lines are drawn from the state of the shift. Nothing extra is stored.

### Money

Game money is drawn like rupiah notes and coins, but amounts are only small numbers. An egg costs 3, and a full order costs 12. Real rupiah amounts, such as 12.000, are too large for our players.

- Every price, total and payment is a whole number of `Money`.
- The screen shows only the number, such as "12". Never add a unit, such as "ribu" or "kepeng".
- Never explain 12 as 12.000. The game does not convert its money to real rupiah.

### A customer's path

```
arriving -> at the items station -> at the money station -> leaving
```

A customer moves to the money station when all prices are sent and all items are packed. The items player can then start the next customer.

The sale itself has these steps, in this order. World 1 skips step 4. In 3-3 and 3-4 the player fills the boxes first, before the sums in step 1. In 4-3 and 4-4 the player chooses the next customer after step 5.

| Step | What happens | Customer's hands |
|---|---|---|
| 1. Ask | The customer asks for the items. The player checks the prices and enters the total. | Both rest on the counter |
| 2. Give | The total is right, so the customer gets the bag | Both rest on the counter |
| 3. Pay | The customer holds out the money and waits | One hand holds the money |
| 4. Change | From World 2. The player took the money, and now gives change from the drawer. | Behind the counter. One hand picks up the change when it is right. |
| 5. Done | The customer leaves | The hand is empty and waves goodbye |

- Money is on screen only from step 3 on. A customer never holds money while asking.
- Patience stops counting when the total is right.
- In World 1, the customer counts as served when the player takes the money. From World 2, they count when the change is right.

### Orders in World 1

| Stage | Order | Total | Patience |
|---|---|---|---|
| 1-1 | 2 different items | 5 to 10 | 45 seconds |
| 1-2 | 3 different items | 9 to 19 | 60 seconds |
| 1-3 | 2 or 3 different items | 5 to 19 | 35 seconds |
| 1-4 | 5 items, at most two of the same kind | 14 to 20 | 75 seconds |

| Item | Price |
|---|---|
| Egg | 2 to 4 |
| Noodles | 3 to 5 |
| Soap | 4 to 6 |
| Soy sauce | 5 to 8 |

- Every shift lasts 2:00. `start()` picks again when a total is above 10 in 1-1 or above 20 in 1-4.
- Two items of the same kind in one order have the same price.
- The payment is exact, so there is no change. The note has no number.
- I checked every possible order. Each total in the ranges above can happen, and none falls outside.

### Between customers, and the end of a shift

- The next customer arrives 2 seconds after the last one leaves. In 1-3, 2-4 and a rush it is 0 seconds.
- At the end of the shift no one arrives anymore. The customer who is being served stays, with the same patience, and still counts when served. Then the shift is over. In co-op this is true for every customer who has already stepped up to a station.
- In 4-3 and 4-4 the other front customer leaves at 0:00 and does not count.
- Reaching the target never ends a shift.

### Learning a new step

The first customer of a stage that teaches something new is a guided customer. The clock and the patience meter stand still until that customer waves goodbye. A tap hand shows where to tap, one place at a time, and Nenek says the step in one short line. The guide is there until the player has a star on that stage. The guided customer counts as served.

The guide in 1-1:

| Step | The hand points at | Nenek says |
|---|---|---|
| 1 | The first item | "Ketuk barangnya, yuk. Berapa harganya?" |
| 2 | The second item | "Nah, sekarang yang ini." |
| 3 | The answer box, not a key | "3 tambah 4 jadi berapa? Ketik di sini." |
| 4 | **Oke**, after the player types | "Sudah? Ketuk Oke." |
| 5 | The money | "Pintar! Sekarang ambil uangnya." |

The hand never points at the right number. A wrong answer gets the same three steps of help as always.

| Stage | The guide teaches |
|---|---|
| 1-1 | Prices, typing the total, taking the money |
| 2-1 | The money drawer |
| 3-1 | The number of pieces first, then the price |
| 3-3 | Filling a box to 10 |
| 4-1 | Scanning, and one sum at a time |
| 4-3 | Choosing who is next |
| 4-4 | The price shelf |
| 5-1, 5-2 | Half price, and "buy 2, get 1 free" |
| 6-1, 6-2, 6-3 | Percentages, full boxes, and shells |

Co-op has no guided customer. In a player's first co-op shift, the tap hand shows the first tap of their job.

### Guides in Worlds 2 to 6

These guides teach only the new step. The steps the child already knows get no hand and no line. The rules of the guide in 1-1 still hold: one hand at a time, one short line, the clock stands still, and the hand never points at the right number, coin or tray. Numbers and items in the table are examples, and the game puts in the real ones.

| Stage | The hand points at | Nenek says |
|---|---|---|
| 2-1 | The drawer, not one coin | "Uangnya lebih. Ambil kembaliannya di laci, ya." |
| 2-1 | The tray, after the first coin | "Hitung uangnya di sini. Mau ganti? Ketuk Hapus." |
| 2-1 | **Oke** | "Sudah pas? Ketuk Oke." |
| 3-1 | The group of items | "Ada 6. Harga satunya berapa? Ketuk." |
| 3-1 | The answer box | "6 kali 2 jadi berapa? Ketik di sini." |
| 3-3 | The row of trays, not one tray | "Isi kotaknya sampai 10. Ketuk loyangnya." |
| 3-3 | The box, after the first tray | "Hitung isinya. Kurang berapa lagi?" |
| 3-3 | The answer box, after the box closes | "Kotaknya penuh! Sekarang hitung harganya." |
| 4-1 | The bundle | "Ketuk barangnya. Tit! Harganya muncul." |
| 4-1 | The answer box | "Yang ini dulu. 2 kali 6 jadi berapa?" |
| 4-1 | The next item | "Sekarang ketuk yang ini." |
| 4-1 | The answer box | "12 tambah 18 jadi berapa?" |
| 4-3 | Between the two front customers | "Ada dua antrean. Siapa dulu? Kamu yang pilih." |
| 4-4 | The tag with the magnifier | "Lho, harganya hilang! Ketuk ini, cari di rak." |
| 4-4 | Nothing, while the shelf is open | "Cari barang yang sama, ya." |
| 5-1 | The half price item | "Yang ini setengah harga. Ketuk dulu." |
| 5-1 | The answer box | "Setengah dari 24 berapa? Ketik di sini." |
| 5-2 | The bundle | "Beli 2, gratis 1. Ketuk dulu." |
| 5-2 | The answer box | "2 gratis. Bayar berapa buah?" |
| 5-2 | The answer box | "Sekarang 4 kali 7 jadi berapa?" |
| 6-1 | The item with the discount | "Yang ini diskon 25%. Ketuk dulu." |
| 6-1 | The answer box | "Potongannya berapa? Ketik di sini." With 50%: "Setengahnya berapa? Ketik di sini." |
| 6-1 | The answer box, not with 50% | "80 dikurangi 20. Itu harga barunya." |
| 6-2 | The group with boxes | "Satu kotak isi 10. Ketuk dulu." |
| 6-2 | The answer box | "Kotaknya dulu. 20 kali 6 jadi berapa?" |
| 6-2 | The answer box | "Sekarang yang lepas. 4 kali 6?" |
| 6-3 | The bracelets | "Harganya pakai kerang. Ketuk dulu." |
| 6-3 | The answer box | "5 kerang jadi 1 koin. 40 kerang jadi berapa?" |

In 2-1 the hand moves to **Oke** after the second coin, whatever the coins are worth. If it moved at the right sum, a child could add coins until it does. When the change is one coin, the hand stays at the tray.

In 4-3 and 4-4 a shift starts with the question "Siapa dulu?". In 4-3 the guide covers that first choice and the customer who is chosen. Both patience meters stand still until that customer leaves.

### Payment and change in World 2

| Stage | Customer pays | Total | Patience |
|---|---|---|---|
| 2-1 | 10 | 3 to 9 | 45 seconds |
| 2-2 | 20 | 5 to 19 | 45 seconds |
| 2-3 | 10 or 20 | 3 to 9 with a 10, 5 to 19 with a 20 | 25 seconds |
| 2-4 | 10 or 20 | 3 to 9 with a 10, 5 to 19 with a 20 | 25 seconds |

| Item | Price |
|---|---|
| Bananas | 6 to 9 |
| Fish | 7 to 9 |
| Coconut | 5 to 8 |
| Corn | 3 to 6 |
| Carrots | 2 to 5 |
| Tomatoes | 2 to 5 |
| Chilies | 1 to 3 |

- Every shift lasts 2:00, and every customer buys two different items.
- `start()` picks the items and the payment from the seed. Change is always at least 1 and at most 15.
- The drawer holds 1, 2, 5, 10 and 20, and never runs out. Any mix with the right sum is right.
- The tray holds up to 10 pieces.
- In 2-4, four customers wait behind the first, and the next one steps up at once.
- These numbers live in a stage table in `packages/game`, so testing can change them.

### Orders, boxes and payment in World 3

Prices are fixed for each item: cream puff 2, donut 3, chocolate bread 4, white bread 5, sponge cake 10. The seed picks the item and the number of pieces.

| Stage | Order | Boxes | Patience | Shift |
|---|---|---|---|---|
| 3-1 | 2 to 10 pieces of one kind, price 2, 5 or 10 | None | 45 seconds | 2:00 |
| 3-2 | 2 to 10 pieces of one kind, price 3 or 4 | None | 45 seconds | 2:00 |
| 3-3 | 10 to 24 pieces of one kind, price 2, 3 or 4 | 1 or 2 | 75 seconds | 3:00 |
| 3-4 | 10 pieces of one kind, price 2, 3 or 4, and 2 to 6 of another, price 2 to 5 | 1 | 75 seconds | 3:00 |

- A total is at most 49. `start()` lowers the number of pieces when the price needs it, so 9 white breads and 4 sponge cakes are the most in 3-1.
- The customer pays with one note, the smallest above the total: 10, 20 or 50. Change is at least 1 and at most 30.
- The drawer still holds 1, 2, 5, 10 and 20. It has no 50.
- An order becomes one to three lines. 13 donuts become 10 × 3, 3 × 3 and 30 + 9. The player solves them in that order.
- `start()` also splits the order into trays. For every box, some trays must add up to exactly 10. In 3-4 one tray holds the other item and never belongs in the box.
- A box closes by itself at 10 pieces. The trays that are left go into the bag, and the customer pays for them too.
- In 3-4 each served customer adds one tier to the wedding cake. The cake is drawn from the number of customers served, so nothing extra is stored.
- The new customer of a stage always comes first. In 3-4 the bride comes first and the groom second.

### Orders and payment in World 4

The seed picks the items, their prices and the size of the bundle.

| Stage | Order | Total | Customer pays | Patience |
|---|---|---|---|---|
| 4-1 | A bundle of 2, and two single items | 11 to 49 | 20 or 50 | 60 seconds |
| 4-2 | A bundle of 2 to 5, and two single items | 51 to 99 | 100 | 75 seconds |
| 4-3 | A bundle of 2 to 5, and one single item | 21 to 99 | 50 or 100 | 75 seconds |
| 4-4 | A bundle of 2 to 5, and one single item | 51 to 99 | 100 | 75 seconds |

| Item | Price |
|---|---|
| Apple | 2 to 4 |
| Milk | 4 to 7 |
| Biscuits | 5 to 9 |
| Tissues | 8 to 10 |
| Shampoo | 11 to 15 |
| Detergent | 12 to 17 |
| Cooking oil | 15 to 20 |
| Rice | 25 to 40 |

- Every shift lasts 3:00. The solo minimum is 2 customers and the target is 3. In co-op they are 3 and 5.
- Only items that cost 10 or less come in a bundle. The largest order is 5 × 9 + 18 + 35 = 98.
- The customer pays with one note, the smallest above the total. The total is never exactly 20 or 50. Change is at least 1 and at most 49.
- An order becomes two or three lines. 3 biscuits at 8, oil for 18 and detergent for 14 become 3 × 8, 24 + 18 and 42 + 14.
- `enterTotal` is rejected until the item of the current line has a price. This is not a miss.
- In 4-4 one item in every order has no price in the computer. It can be the bundle or a single item. After the order, the seed also picks which item that is, and the six different kinds on the shelf. One of them is the missing item. Other items of the order keep their price there.
- The new customer of a stage always comes first. In 4-4 Om Koper stands first in one queue and Tante Pantai first in the other.

### Orders and payment in World 5

The seed picks the items, their prices, the discount and the number of pieces.

| Stage | Order | Total | Customer pays | Patience | Shift |
|---|---|---|---|---|---|
| 5-1 | One half price item, and two normal items | 28 to 84 | 50 or 100 | 75 seconds | 3:00 |
| 5-2 | 3 to 6 pieces with "buy 2, get 1 free", and one normal item | 21 to 80 | 50 or 100 | 75 seconds | 3:00 |
| 5-3 | One half price item, and two normal items. Only one normal item in the rush. | 21 to 83 | 50 or 100 | 75 seconds, or 50 in the rush | 3:00 |
| 5-4 | One discount of either kind and one big item. With half price also one normal item. | 114 to 199 | 150 or 200 | 90 seconds | 4:00 |

| Item | Price | Discount |
|---|---|---|
| Socks | 2 to 5 | Buy 2, get 1 free |
| Notebook | 2 to 6 | Buy 2, get 1 free |
| Shirt | 5 to 10 | Buy 2, get 1 free |
| Ball | 10 to 18, even | Half price |
| Umbrella | 20 to 28, even | Half price |
| Bag | 40 to 48, even | Half price |
| Fan | 125 | None. Big item. |
| Rice cooker | 110 to 140, in steps of 5 | None. Big item. |

- The normal items are shampoo, detergent, cooking oil and rice, with their World 4 prices.
- The solo minimum is 2 customers and the target is 3, or 4 in 5-3. In co-op they are 3 and 5, or 3 and 6 in 5-3.
- An order has one discount, and the discounted item is always the first. It becomes two or three lines. Half price: 24 : 2, 12 + 14 and 26 + 18. Buy 2, get 1 free: 4 pieces to pay for out of 6, 4 × 7 and 28 + 15. There the answer 28 on the first line is right too, and skips the second.
- The pieces to pay for are the pieces minus one for every full group of three: `count - Math.floor(count / 3)`.
- A half price item always has an even price, so every result is whole.
- The customer pays with the smallest amount above the total: 50, 100, 150 or 200. The total is never exactly one of these. Change is at least 1 and at most 49, so the drawer still holds 1, 2, 5, 10 and 20.
- 150 is a note of 100 and a note of 50, and 200 is two notes of 100. `takeMoney` takes both.
- As in World 4, `enterTotal` is rejected until the item of the current line is scanned. This is not a miss.
- The new customer of a stage always comes first. In 5-4 Bang Kuat comes first and Om Piyama second.
- The totals were checked on 80,000 generated orders in the playable screens.

### Orders and payment in World 6

The seed picks the items, their prices, the percentage and the number of pieces.

| Stage | Order | Sums | Total | Customer pays | Patience | Shift |
|---|---|---|---|---|---|---|
| 6-1 | A jacket or scarf with a percentage, and one umbrella or bag. With 50%, both an umbrella and a bag. | 3 | 52 to 156 | 100, 150 or 200 | 90 seconds | 4:00 |
| 6-2 | 12 to 35 bakpia or key rings: 1 to 3 full boxes and 2 to 5 loose pieces. Then a batik shirt. | 4 | 96 to 415 | 100 to 450 | 105 seconds | 4:00 |
| 6-3 | 2 to 5 bracelets with a price in shells, a beach cloth and a batik shirt | 4 | 109 to 225 | 150 to 250 | 105 seconds | 4:00 |
| 6-4 | Full boxes of 10, 20 or 30 pieces. Either bakpia or key rings with a jacket or batik shirt that has a percentage, or bracelets in shells with a jacket or batik shirt and a toy bajaj. | 3 or 4 | 102 to 485 | 150 to 500 | 120 seconds | 5:00 |

| Item | Price |
|---|---|
| Jacket | 80 to 120, in steps of 10 |
| Scarf | 40 to 60, in steps of 10 |
| Batik shirt | 60 to 100, in steps of 10 |
| Bakpia | 4 to 9 |
| Key ring | 3 to 6 |
| Bracelet | 10 to 50 shells, in steps of 5 |
| Beach cloth | 45 to 75, in steps of 5 |
| Toy bajaj | 35 to 65, in steps of 5 |
| Umbrella | 20 to 28, even |
| Bag | 40 to 48, even |

- The solo minimum is 2 customers and the target is 3. In co-op they are 3 and 5.
- The percentage is 10, 25 or 50. 10% and 50% need a price that is a multiple of 10, and 25% needs a multiple of 20. One item in an order has it at most.
- 10% and 25% are two lines: 25% of 80 is 20, then 80 − 20. 50% is one line, and its answer is the new price.
- An item in boxes is one line for the full boxes, `count - count % 10`. If there are loose pieces, it has one more line for them and one to add the two.
- A shell price becomes one line, shells : 5, before the multiplication. `Money` never holds shells. The price in shells is its own number on the item.
- The customer pays with the smallest multiple of 50 above the total, as notes of 100 and at most one 50. The total is never a multiple of 50. Change is at least 1 and at most 49, so the drawer still holds 1, 2, 5, 10 and 20.
- `takeMoney` takes all notes, up to five.
- As before, `enterTotal` is rejected until the item of the current line is scanned. This is not a miss.
- The new customer of a stage always comes first: Teh Syal in 6-1, Pak Dalang in 6-2 and Bli Selancar in 6-3. In 6-4 the first five are Kak Konten, Bos Cilik, Teh Syal, Pak Dalang and Bli Selancar.
- After the new one come the regulars and the older customers of Worlds 2 to 5. Mbak Ayu and Mas Bagus come back only in the ending.
- The discounts of World 5, half price and "buy 2, get 1 free", do not come back.
- World 6 has no two queues, no missing prices, no rushes and no big items.
- In 6-4 one cloth falls from the sign for each customer served. The sign is drawn from that number, so nothing extra is stored.
- The totals were checked on 240,000 generated orders in the playable screens.

### Profit report

A passed shift in World 6 ends with one more sum, before the stars.

- The report uses the largest order that counts as served. The cost is two thirds of it, rounded to ten: `Math.round(sold * 2 / 30) * 10`. The profit is 14 to 165.
- It has no deadline. It counts its own misses, and grandma helps in the same three steps.
- It comes after the shift is over. `apply()` rejects every other action then, and `enterProfit` once it is solved. A pause does not hold it back.
- The shift remembers only the total of the largest counted order, the misses on the profit and whether it is solved. `reportOf(shift)` works out the rest.
- It never changes the stars, and the client can work out `outcome(shift)` before it.
- The ticket to the next city is only a picture. Nothing is stored.
- A failed shift has no report.
- The board says "Pesanan terbesar", with "Laku", "Modal" and "Untung". Under it a bar shows the cost as a part of the sales. The receipt says, for example, "224 − 150 =", with "Untung" beside the answer.
- The ticket appears with "Lanjut" as soon as the profit is right: "Tiket ke" Yogyakarta after 6-1, Bali after 6-2 and Jakarta after 6-3, and "Tiket pulang ke Warung" after 6-4.
- The shift is saved as the report comes, or as Ulangi or Peta leaves a pause card before it. "Ulangi" in its pause dialog does what "Main lagi" of the results does.
- If a co-op player leaves during the report, Oyen does not answer it. The report closes, and both players see the stars.

### Rushes

5-3 has one rush in each shift, and it is always customers 2 and 3.

| Moment | What happens |
|---|---|
| The last sum of customer 1 | The client shows "Sebentar lagi ramai!" |
| Customer 2 arrives | "Serbu!" for 1.8 seconds. Time is stopped, and actions are rejected without a miss. |
| Customers 2 and 3 | Four people wait, orders have two items, and patience is 50 seconds |
| Customer 4 arrives | The client shows "Fiuh, sepi lagi." |

- `start()` places the rush, so it is the same for both players in co-op.
- The 1.8 seconds use `pause()` and `resume()`, so every deadline moves by the same amount. The end of "Serbu!" is a deadline of its own.
- People who wait in the crowd do not lose patience. Only the served customer does.
- The announcements are drawn from the state of the shift, so nothing extra is stored.

### Two queues

4-3 and 4-4 have two queues. The player serves one customer at a time, and an order is always finished before the next choice.

| What the player does | Patience of the served customer | Patience of the other front customer |
|---|---|---|
| Scans or solves a sum | Normal speed | Half speed |
| Sees grandma's help | Normal speed | Stopped |
| Looks at the price shelf | Normal speed | Stopped |
| Takes money or gives change | Stopped | Stopped |
| Chooses who is next | No one is served | Both drop at half speed |

- If the other front customer runs out of patience, they leave and the next person in that queue steps up. The current order goes on.
- A deadline depends on the speed. `apply()` works out the patience that is left, and sets a new deadline each time the speed changes.
- People behind the front customers do not lose patience.
- The customers are numbered as with one queue, and customer n stands in queue n % 2. A shift starts with the choice.
- The goodbye comes first, with both meters stopped. Then the queue of the one who left has its next person at the front, with full patience.
- Grandma helps from the second wrong answer to a sum until that sum is right.
- At 0:00 every front customer who is not being served goes home uncounted. During the choice, the shift is over then.
- With no timer, the shift ends after target + 2 customers who were chosen, and the other front customer goes home uncounted.
- In a guided shift, time stands still until the first chosen customer leaves.

A customer leaves in one of three ways:

| Ending | Counts as served? |
|---|---|
| The player solved it, with or without a hint | Yes |
| Grandma had to show an answer | No, but the customer leaves happy |
| Patience ran out | No |

### What the screens show

The register and the scanner never add anything up.

- While giving change, the receipt shows the sum without its answer, such as "20 - 12 =".
- In World 3 the receipt shows "6 × ? =" until the player taps the tray, and then "6 × 3 =".
- From World 4, a scan shows the price on the scanner and on the item's tag. An item that is not scanned waits on the belt, the receipt shows "?", and **Oke** stays off.
- A half price sum is "20 : 2 =" with the word "Setengah". ":" is the division sign that Indonesian schools use.
- "Buy 2, get 1 free" shows "6 buah" and "Bayar ... buah". The free pieces get a "Gratis" ribbon after that sum is right. They have it from the scan while Nenek guides the first customer, and from the second miss.
- World 5 never says "50%". Percentages start in 6-1.
- From 6-1 the shop shows the discount as "Diskon 25%", and the item has a round red mark with the percentage.
- For 10% and 25% the receipt shows "25% dari 80 =" with the word "Potongan", then "80 - 20 =" with "Harga baru".
- For 50% the receipt shows "50% dari 80 =" with "Harga baru" at once.
- Once the new price is worked out, the item's tag shows it beside the old price, which is crossed out.
- Full boxes and loose pieces are one group on the belt, with one tag for the price of one piece and a sign "1 kotak isi 10". One scan is enough.
- The receipt shows the full boxes first, "20 × 6 =" with "2 kotak", then the loose pieces, "4 × 6 =" with "4 buah", then "120 + 24 =" with "Jumlah". The batik shirt is added last.
- In 6-2 Pak Dalang says "Borong 24 bakpia, ya!".
- A price in shells is on a `sand` tag, "40" and a shell, beside a sign with 1 coin, "= 5" and a shell. It is said as "40 kerang". The scanner shows no number for it.
- For it the receipt shows "40 : 5 =" with "Harga". After that answer the tag shows the price in coins, and no screen, label or help shows that price before, and nothing says it. The bracelets are then added up as "4 × 8 =" with "Jumlah".
- In 6-3 Bli Selancar says "4 gelang, Bli!".
- In 6-4 a sign with "Laris Manis" above "Jakarta" hangs between the customer and grandma, under three cloths. Each customer served takes one away, in the order "Laris", "Manis", "Jakarta". It falls in under a second, and with reduced motion it is gone at once. The customer's bubble is under the sign, and grandma's bubble covers it.
- Behind the results of a passed 6-4 the whole sign hangs from the front of the counter, also with two customers served. After a failed shift there is no sign.
- In 6-4 the sums are in this order. With a percentage: the boxes, the percentage (two sums for 10% and 25%, one for 50%), then "Jumlah". With shells: "Harga", the boxes, "Jumlah" with the jacket or shirt, then "Jumlah" with the bajaj.

### Single player

The player does every step, one customer at a time, as Bimo or Tala behind the counter. The same child is behind the title and the results, and Tala is at the title until one is chosen. The still picture that the title shows until the shop is in always has Tala. Prices stay on the receipt, so the game does not become a memory test. Oyen packs the bags, and in World 3 the player picks the trays for the boxes. The target is lower than in co-op. Later stages get harder through longer lists and bigger numbers, not through doing two things at once.

### Actions

| Action | Seat | Notes |
|---|---|---|
| `reveal(item)` | items | Shows the item's price. From World 4 this is a scan. A bundle needs one scan. A discounted item shows its old price. If the price is missing, the scanner shows "?" and the item stays hidden. |
| `openShelf()`, `closeShelf()` | items | World 4, stage 4-4. Actions, because the other queue stops waiting while the shelf is open. The shelf opens only after a scan found no price, and while it is open `reveal` and `enterTotal` are rejected. |
| `lookUp(item)` | items | World 4, stage 4-4. The item tapped on the shelf. The same item reveals the price and closes the shelf. Another item is a lookup miss. |
| `pickQueue(queue)` | items | World 4, stages 4-3 and 4-4. Chooses the next customer. |
| `sendPrice(line, amount)` | items | Co-op only. For several of the same item, the player works out the combined price. In World 5 the player also works out the discount, and sends the price after it. In World 6 also percentages, boxes and shells. |
| `pack(item)` | items | One tap puts an item in the bag, after its price is sent. Oyen does this in solo. |
| `fillBox(tray)` | items | World 3. Puts one tray in the open box. The player does this in solo too. A tray that does not fit is a packing miss. |
| `takeBack()` | items | World 3. Takes the last tray out of the open box, with Hapus. |
| `enterTotal(amount)` | money | Checked at once. In Worlds 3 to 6 it answers the current line, also when the line asks how many pieces to pay for. |
| `sendCost()` | items | World 6, co-op only. Sends the cost in the profit report to the money player. |
| `enterProfit(amount)` | money | World 6. Answers the profit report. |
| `takeMoney()` | money | One tap on the money in the customer's hand, also when it is several notes |
| `giveChange(money)` | money | The list of notes and coins given back, sent once when the player taps Oke. From World 2. |

Picking up coins, and taking one back with Hapus, happens only on the player's screen. It is not an action. Digits typed while the drawer is open are not an action either, so they never count as a miss.

In co-op, each price stays on the money player's screen for about 3 seconds. This is only a display rule. The items player can send a price again at any time.

The items player can be one customer ahead. While one customer is at the money station and another waits there, no new customer comes to the items station.

In World 5 the items player solves the discount before sending. A half price item of 24 is sent as 12. For "buy 2, get 1 free", 6 shirts at 7 are sent as 28. The money player then only adds the prices.

In World 6 the items player also solves percentages, boxes and shells, and sends the finished price. 24 bakpia at 6 are sent as 144, and 4 bracelets at 40 shells are sent as 32.

A wrong combined or discounted price goes back to the items player, with the same help as a wrong total. The money player never receives a wrong price. It does not affect the third star.

### Wrong answers

1. The customer looks puzzled, and the player tries again.
2. Grandma gives a hint.
3. Grandma shows the answer. The customer no longer counts as served.

Nenek's hint starts from the largest price: "Mulai dari 4. Lalu hitung 3 lagi." Her third step shows the sum with blocks, and the player enters the answer. Under the third step of every sum she asks for it, such as "Ketik 18, ya!"

For change she counts up from the total: "Mulai dari 7. Hitung sampai 10." From a 50 she jumps by tens: from 36 to 40, then to 50, so the change is 4 and 10. From a 100 she goes to the next ten, then straight on: "Mulai dari 64. Hitung ke 70, lalu ke 100." Her third step for a payment of 10 or 20 shows the total and the change as blocks, and the coins to tap. From a 50 or a 100 it shows the jumps on a number line, and the coins.

For a multiplication she counts in jumps, "Lompat 3: 3, 6, 9, ... 6 kali, ya.", and then shows rows of blocks with a running total. For a large addition she adds the tens first, "Mulai dari 42. Tambah 10 jadi 52. Lalu tambah 8.", and then shows the same jumps on a number line. From World 5 she starts from the bigger number, whichever comes first.

A wrong discount:

| Miss | Half price | Buy 2, get 1 free |
|---|---|---|
| First | The customer looks puzzled | The customer asks again: "Hmm, bayar berapa buah?" |
| Second | Grandma halves the tens, then the ones: "Setengah 20 itu 10. Setengah 8 itu 4." | "Yang gratis tidak dibayar. Hitung sisanya." |
| Third | Two equal rows of blocks, with tens and ones | Groups of three, with the free piece crossed out |

In World 6, every new sum gets the same three steps.

| Sum | Second miss | Third miss |
|---|---|---|
| 10% of a price | "10% itu dibagi 10." | A bar in 10 equal parts |
| 25% of a price | "Setengah 80 itu 40. Lalu setengah lagi." | A bar in 4 equal parts |
| 50% of a price | "50% itu setengah. Bagi 80 jadi dua." | A bar in 2 equal parts |
| The new price | She counts back, tens first | The same steps, from top to bottom |
| Full boxes | "2 × 6 itu 12. Lalu kali 10." | One row for each box, with a running total |
| Shells to coins | "Tiap 5 kerang jadi 1. Ada berapa kali 5?" | The shells in groups of five |
| A large addition | She starts from the bigger number and adds hundreds, tens, then ones | The same jumps |
| Profit | She counts up from the cost | The same jumps |

The total and the change each count their own misses, so the change starts with three fresh tries. If grandma showed either answer, the customer does not count as served. After wrong change, the tray empties.

In Worlds 3 to 6 each line counts its own misses, so every line starts with three fresh tries. Packing misses are counted apart. They never affect the stars or whether the customer counts as served. After three, Nenek points to a tray that still leads to a full box. Lookup misses in 4-4 work the same way: after three, Nenek points to the right item on the shelf.

### Time

- Patience, arrivals, Oyen's moves and the end of the shift are all deadlines. `nextDeadline()` returns the earliest one.
- `pause()` stops time. `resume()` moves every deadline later by the length of the pause.
- A customer leaves 1 second after the patience meter looks empty. A slightly late tap on a slow connection then still counts.
- No-timer mode has no patience and no shift clock. The shift ends after the target plus two customers.
- A no-timer shift can still earn all three stars, and can still fail if Nenek has to show too many answers.

### Stars

| Result | Rule |
|---|---|
| Failed | Fewer customers served than the minimum |
| 1 star | Reached the minimum |
| 2 stars | Reached the target |
| 3 stars | Reached the target, with at most one answer wrong on the first try. Totals and change count together. In Worlds 3 to 6 all lines of one order count as one answer. The profit report never counts. |
| Gold star | 3 stars and no mistakes |

The minimum and the target of Worlds 1 to 3, in customers. These are first numbers, to adjust after testing. The other worlds have theirs with their orders.

| Stage | Solo minimum | Solo target | Co-op minimum | Co-op target |
|---|---|---|---|---|
| 1-1, 1-2 | 2 | 4 | 3 | 6 |
| 1-3 | 3 | 5 | 4 | 8 |
| 1-4 | 2 | 3 | 3 | 5 |
| 2-1, 2-2 | 2 | 4 | 3 | 6 |
| 2-3 | 3 | 5 | 4 | 8 |
| 2-4 | 3 | 6 | 5 | 9 |
| 3-1, 3-2 | 2 | 4 | 3 | 6 |
| 3-3, 3-4 | 2 | 3 | 3 | 5 |

### Open stages

We calculate open stages from progress and never store them.

- Stage 1-1 is always open.
- A stage opens when the stage before it has at least 1 star.
- The first stage of a new world also needs 6 stars from the world before it. A player with 6 stars who has not passed the boss stage sees "Lulus 1-4 dulu" on the map, or "Lulus 2-4 dulu", "Lulus 3-4 dulu", "Lulus 4-4 dulu" and "Lulus 5-4 dulu" in the next worlds.
- World 6 is the last world. Its gate says "Lulus 6-4 dulu", and needs no 6 stars. After 6-4 it is the button "Pulang", which plays the ending again.
- The client plays the ending the first time 6-4 gets a star. It knows this from the progress before and after the shift, so nothing extra is stored.
- The savings jar shows the stars of one world as coins, up to 12. It stands on the counter when a shift ends, and a failed shift never takes coins out. It is calculated from progress too.
- 3 stars on all four stages of a world earn its badge: Jagoan Warung, Pasar, Toko Roti, Minimarket, Hypermarket or Cabang. When 6-4 earns both, the badge comes before the ending.
- A gold star unlocks funny hats and shop decorations.
- Solo and co-op share one star result for each stage. Co-op stars go to both accounts, and each account keeps its best. Stars saved further on start to count for a new world once the player reaches that stage.

This gives us the co-op rule for free. If Tala is at 1-2 and earns stars on 2-3 with Bimo, those stars are saved. But 2-3 stays closed on her map until she passes the stages before it.

## 4. Solo play

```
-> tap Main on the title
  -> read the save                     R: SaveStore   E: unreadable save -> escape: keep a copy, start fresh
  -> no child chosen yet: play the opening, then ask for Bimo or Tala
    -> save the choice                 R: SaveStore   E: storage full or blocked -> escape: keep it in memory, tell the player
  -> open the map of the newest world with an open stage
    -> loadSet, for a world after World 1              E: offline -> escape: Nenek's card, and the World 1 map behind it
-> open a stage
  -> openStages(progress)              R: SaveStore   E: unreadable save -> escape: keep a copy, start fresh
  -> loadSet(stage), the art of its world                E: offline -> escape: Nenek's card, "Coba lagi" or back to the map
  -> start(stage, solo, seed, now)
-> play, once for each tap or deadline
  -> apply() or expire()                              E: Rejected -> escape: show the "try again" reaction
  -> draw the new state                R: Renderer    E: graphics context lost -> retry: the shift stands and the graphics are rebuilt
                                                      E: not back in 5 s -> escape: Nenek's card
  -> play sounds                       R: Audio       E: no audio -> escape: play in silence
-> finish the shift
  -> outcome(shift)
  -> merge into saved progress         R: SaveStore   E: storage full or blocked -> escape: keep it in memory, tell the player
  -> if signed in, send progress       R: Api         E: offline -> retry: when the connection is back (section 5)
```

Solo code uses plain functions and Solid signals. It does not load Effect.

The shift pauses when the page is hidden, the phone turns to portrait, or the player taps pause. A "3, 2, 1" countdown plays before it continues, after every pause.

It also stands while the browser has taken the graphics away, and goes on by itself when they are back. If they are not back after 5 seconds on a visible page, the child gets what a phone without graphics gets: the shop closes, and the map shows Nenek's card. The 5 seconds do not run behind the pause card, and until they are over the pause button still leads to Ulangi and Peta.

Every shop is in 3D on every phone. On a slow phone a shift goes on lighter, and so does every later shift until the game is closed. A shop that is slow to download is waited for. A phone that cannot draw 3D still shows the maps, and each stage shows Nenek's card.

A solo shift is kept only in memory. If the child closes or reloads the page, or taps Ulangi or Peta, or the graphics do not come back, the shift is gone. It is not a fail and changes nothing in the save. A shift that is already over, as "Tanpa batas waktu" in the pause card can make it, is not gone: Ulangi and Peta save it first, and skip a profit report.

Back, on Android or by a swipe from the edge of the screen, does not leave a shift or its profit report. It opens the pause card, and with the card open it closes it, as Lanjut does. In the last goodbye of a finished shift, and while the phone is held upright, it does nothing. On the title, a map or a result it leaves the game.

### Without internet

- A service worker keeps the files for the title, the map, World 1 and the fonts after the first visit. It keeps the files of another world when the player first opens it. Each file is downloaded once, and a new version downloads only the files that changed.
- It never answers `/api`, `/auth` or `/ws`. These always go to the network.
- While a stage, a map or the ending downloads, or "Coba lagi" looks for a new version, a note says so. A second tap on the same button leaves that download running, and after a tap on anything else it no longer opens by itself.
- A new version loads in the background and takes over the next time the game opens. When a world does not download, "Coba lagi" on that card looks for a new version and reloads into it, on the title, unless the game is open in a second tab. Without a new version or internet it tries the download again, and a tap on anything else calls it off. If the new version was already taking over, the page then goes on without a reload until the next "Coba lagi". It never reloads a running shift. File names contain a hash, so old and new files cannot mix.
- A co-op room that needs a newer version shows "Muat ulang". That reload activates the waiting version first.
- `manifest.webmanifest` sets the name, the icons, `display: fullscreen` and `orientation: landscape`.

### Portrait

The game is not playable in portrait. A phone or a tablet shows Oyen under a sign, "Putar HP-mu untuk main", and a big Main button. On a phone or a tablet this button asks for fullscreen, and so does Main on the title, for a player who turned the device first. A computer never goes fullscreen. It has no button here, and a window that is higher than wide says "Lebarkan jendela untuk main". The game checks what the browser supports, not which phone it is.

Players can add the game to their Home Screen, which hides the browser bar. This is optional, and there is no app store release for now.

### Messages for problems

Nenek says when something goes wrong and what to do. A message never appears during a shift, except when the connection drops in co-op. When the graphics do not come back, the shift closes first and the card comes on the map. After 30 minutes of play she suggests a rest on the map: "Warungnya istirahat dulu, yuk. Minum air dan regangkan tangan." The game never uses daily rewards, streaks, notifications or limited-time events to bring children back.

| Problem | Text | Buttons |
|---|---|---|
| A stage of World 1 does not download | "Internetnya putus. Yuk, coba lagi." | Coba lagi, Peta |
| A shop cannot be drawn on this phone | "Gambarnya belum bisa muncul di sini. Nanti coba lagi, atau pakai HP atau tablet lain, ya." | Oke |
| Stars cannot be saved on the device | "Bintangmu belum bisa disimpan di sini. Kamu masih bisa main, tapi jangan tutup dulu, ya." | Oke |
| The save is damaged | "Aduh, catatan bintangnya rusak. Yuk, mulai dari awal lagi." | Oke |
| No internet, when opening co-op or the account | "Internetnya putus. Main sendiri tetap bisa." | Coba lagi, Main sendiri |
| Sign-in is cancelled or Google does not answer | "Anda belum masuk. Bintang di HP ini tetap aman." | Oke |
| No internet, when signing out | "Anda belum keluar. Keluar perlu internet, supaya bintang anak tersimpan dulu di akun." | Oke |
| The session of a save with a profile has ended | "Anda perlu masuk lagi. Bintang di HP ini tetap aman." | Masuk dengan Google |
| A return from Google with another account than the one signed in | "HP ini masih masuk dengan akun di bawah. Untuk memakai akun lain, ketuk Keluar dulu." | Keluar |
| The account is deleted | "Akun Anda sudah dihapus." | Oke |
| Back from Google for a deletion, and the last question does not come | "Tidak ada yang dihapus." | Oke |
| The same, with another Google account | "Itu akun Google yang lain. Tidak ada yang dihapus." | Oke |
| The same, without internet | "Internetnya putus. Tidak ada yang dihapus." | Coba lagi, Main sendiri |
| The same, when the server has a problem | "Ada yang macet. Tidak ada yang dihapus. Coba lagi nanti, ya." | Coba lagi, Main sendiri |
| The same, without a session | "Anda belum masuk. Tidak ada yang dihapus." | Oke |
| The last question, more than 10 minutes after the sign-in | "Sudah lewat 10 menit sejak Anda masuk. Tidak ada yang dihapus." | Oke |
| A deletion may have been sent, and no word comes of it | "Belum ada kabar apakah akun sudah terhapus. Nanti cek lagi di Untuk orang tua, ya." | Oke |
| Sign-in in the browser inside another app | "Google belum bisa dipakai di dalam aplikasi ini. Buka menunya, lalu pilih \"Buka di browser\" untuk pindah ke Chrome atau Safari. Bintang anak tetap tersimpan di aplikasi ini." | Masuk dengan Google |
| Another Google account, before deleting the account | "Itu akun Google yang lain. Tidak ada yang dihapus." | Oke |
| The connection drops in co-op | "Sambungan putus. Sebentar, ya." | None. It tries again by itself. |
| The code is wrong or closed | "Kodenya tidak ketemu. Coba lihat lagi, ya." | Oke |
| Another friend is already in | "Sudah ada yang main di sana." | Oke |
| The host said no | "Belum boleh masuk. Tanya temanmu dulu, ya." | Oke |
| The stage is not open | "Stage ini belum buka." | Oke |
| Too many tries | "Tunggu satu menit, lalu coba lagi." | Oke |
| The server has a problem | "Ada yang macet. Coba lagi nanti, ya." | Coba lagi, Main sendiri |
| The game is too old for co-op | "Ada yang baru di warung! Muat ulang dulu, ya." | Muat ulang |

### Drawing sideways on an iPhone

When the browser cannot lock landscape and the player taps Play in portrait, one root element holds the whole game and turns 90 degrees.

- The canvas and all controls are inside that element, so they turn together. CSS sizes use the turned width and height, not `vw` and `vh`.
- One function, `toGame(x, y)`, turns a touch position on the canvas into game coordinates. Hit testing uses only its result. Buttons need nothing, because the browser handles turned elements.
- Safe areas turn too: the notch at the top of the phone is at the left or right of the game.
- When the viewport itself becomes landscape, the element turns back to normal.
- In this mode, portrait does not pause the shift. The pause button does.

### Tablets

The game has a design height of 390 and a design width of 640 to 844. It is drawn larger until it fills the width. If height is left, the sky and the counter get taller: the scene is anchored to the counter, and the title, map and other full scenes are centered with more sky. Dialogs and the number panel keep their proportions, and the panel is as tall as the screen.

### The opening and the chosen child

- The opening plays when neither the save nor the signed-in profile has a chosen child. Nothing else is stored for it.
- Once a parent has signed in, the choice is also saved in the profile of the account (section 5). On a new phone, the child then sees the same stars and the same Bimo or Tala.
- If the phone is offline, the choice stays in the save and goes to the account later. The last choice that reaches the Worker wins.
- "Lewati" skips the pictures, but not the choice.
- The face button on a map opens the choice again. Going back keeps the old child. "Lihat cerita" lists the scenes the child has reached, and returns to the choice after one. While that is only the opening, it plays at once.
- The choice changes only the pictures. It never changes a shift, stars or open stages.

A later scene plays before the map of a world, from its gate or from "Main", or before the shift of a stage, after "Mulai":

```text
App: a world's map or a stage is asked for
  -> no scene there, or a star on that stage (a map: the world's first stage): the map or the shift
  -> import() the rule
     -> import() the scene          E: download fails -> the map or the shift, and the scene comes another time
     -> read the stored save again (another tab may have seen it)
     -> seen: the map or the shift
     -> the scene -> last line or "Lewati" -> save its name -> the map or the shift
```

- The clock of a shift starts after its scene.
- No scene plays when a shift is left, except the ending below, or when it starts again from its own screens.
- A scene is reached once it is seen, or once the stage it comes before has a star (a map: the world's first stage), so one that was passed before it came to the game is listed too. An open stage is not enough. Watching it again saves nothing. The ending comes after 6-4, and only the star on 6-4 counts for it.
- A scene is in `apps/web/src/story`. Another one needs its lines, its pictures and its place in `scenes` in the set of its world (`apps/web/src/world`): `map`, the stage, or `end`. "Lihat cerita" lists it once it has its entry in `story/list.ts` and its title. The service worker then keeps it with that world. Without its pictures it can still be read.

The ending is the one scene after a stage. It plays on the same story screen:

```text
finish a shift: the first star of 6-4 (none saved before, one or more now) -> the ending is due, and downloads ahead
  -> leave the results or the pause for the map
     -> the badge first, if it was earned too      E: download fails -> the ending
     -> import() the ending                        E: download fails -> the map
        -> twelve lines on five pictures -> the logo -> "Selesai" -> the map
"Pulang" on the World 6 map -> the same ending -> the map
                                                   E: download fails -> Nenek's card, "Coba lagi" or the map
```

- Nothing is saved for it. "Main lagi" and "Ulangi" keep it due. Closing the game before or during it only loses that it plays by itself: "Pulang" and "Lihat cerita" have it once 6-4 has a star.
- "Lewati" also goes to the map. After the last line it is gone, and so are the dots and the bubble while the logo fades in. With reduced motion the logo is there at once.

### When a shift fails

Grandma closes the shop for the day, and the screen shows how many customers were served and how many more were needed. One tap starts a new shift with new prices. There are no lives and no waiting time. A failed replay never removes stars or locks a stage.

The browser counts fails in a row for each stage. After two, grandma offers a normal shift without a timer, or a longer shift with more patient customers, where patience and shift length are half as long again. Both can earn stars. The help lasts for one shift, and the player can say no. Ulangi or Peta in a shift that is not over, closing the game or an empty battery do not count as a fail and do not reset the count. Only passing the stage resets it. The count stays on the device, because it does not matter anywhere else.

## 5. Accounts

This is step 2, sign-in and the cloud save. It comes out before co-op.

- Playing needs no account. Nothing stops a guest before the game, and a guest's stars stay on the device.
- A parent signs in with Google. There is no other way to sign in.
- One account has one save, kept in one profile. Several children, nicknames and pictures wait for co-op.
- Two saves are combined with the best result of each stage, as in `merge()`. No path lowers a result in the account.
- Consent is asked after sign-in, before any star reaches the database. The game never asks for an age.

The title has a small sign-in button next to **Main**, but quieter. A new phone then gets the stars back before the opening asks for Bimo or Tala. The title also has one short line with links to the terms and the privacy page. Playing asks for no consent. In the settings, **Untuk orang tua** has sign-in, the terms and the privacy page. After sign-in it shows the email, **Keluar** and **Hapus akun**. The button on the title opens the same screen, so that a parent reads what signing in does before leaving the game. Google refuses sign-in in the browser inside another app, such as Instagram or Facebook. The screen then says so, and how to open the game in Chrome or Safari. The stars stay in that app.

`/tentang`, `/ketentuan` and `/privasi` are pages without the game. **Kembali ke game** and the browser's Back lead to where the parent left: the title or the map of the same world, with the same cards open. A story scene before that map does not come again. If the map does not download within 8 seconds, the title comes instead. A reload of the game starts at the title.

The consent screen and the question whose stars they are are states of the card **Untuk orang tua**. After a sign-in as another parent was refused, the card first shows who is signed in and **Keluar**, and the consent text or the question comes the next time the card opens. A parent who has no profile yet never agreed, so there is nothing for **Hapus akun** to delete, and the card does not show it. On the question about the stars, in both of its steps, **Hapus akun** is in the row of the title, between the title and the close button. A parent can so delete the account without answering first, and the stars on this phone stay as they are.

After **Setuju**, also one that failed, the card asks `GET /api/me` and shows what the server has, and **Tidak setuju** asks first and sends nothing for a parent who agreed. The server deletes only a parent who never agreed, so a yes that seemed to fail is never answered by a no that keeps the account without a word.

The game asks the server only when the save has a `profileId`, or `localStorage` has the key `larismanis.account`. The parent's tap on sign in sets the key, and [the database design](database-design.md#the-sign-in-mark) says when it goes. It covers a game closed during the consent screen or the question, when `profileId` is still null. A guest downloads nothing of Effect or the contract before a tap on **Masuk** or **Untuk orang tua**.

### Sign in and give consent

```
-> a parent taps the sign-in button
  -> set larismanis.account           R: SaveStore
  -> GET /auth/google/start
    -> rate limit                      R: SignInLimiter E: TooMany -> escape: back to the game with a message
    -> make state, PKCE and nonce      R: SecureRandom
    -> keep them in a signed cookie for 15 minutes
-> GET /auth/google/callback                            every answer clears that cookie
  -> rate limit                        R: SignInLimiter E: TooMany -> escape: back to the game with a message
  -> check state                                        E: BadState -> escape: back to the game with a message
  -> the parent cancelled                               escape: back to the game with a message
  -> swap the code for an identity     R: GoogleAuth    E: network or 5xx -> retry x2, then escape: back to the game with a message
  -> this browser has a session of another parent -> escape: change nothing, back to the game with a message
  -> find or create the parent         R: Db            E: DbFailed -> retry x2, then escape: back to the game with a message
  -> create a session                  R: Db, SecureRandom
    -> delete the session that this browser had before
  -> back to the game
-> GET /api/me                         R: Db
  -> consent needed: show the consent screen
    -> Setuju: POST /api/consent       R: Db            E: DbFailed -> retry x2, then escape: 503
      -> one batch: save the version and the time, and create the profile if there is none
    -> Tidak setuju: DELETE /api/consent                R: Db
      -> never agreed: delete the parent
      -> sign out
  -> join the save on the device with the account, as below
    -> ask only in the last row of the table, or when the save came from another account
  -> set profileId in the save on the device
  -> PUT /api/profiles/:id/progress    R: Db
    -> merge() the answer into the save
```

- After sign-in the Worker sends the browser to an address in the game, never to an address from the request. It is `/?masuk=` and a result: `ok`, `batal` (the parent cancelled), `akun-lain` (this browser is signed in as another parent, and nothing changed), or `coba-lagi` (everything else that did not work). The list is `SignInResult` in `packages/protocol`.
- The identity is the ID token that Google's token endpoint answers with. The Worker checks who issued it, who it is for, when it ends and its nonce, and stores no token of Google.
- A browser sends both cookies with the prefix `__Host-` on a deployed Worker.
- When sign-in is cancelled or does not work, the save on the device stays as it was.
- The Worker finds a parent only by Google's ID, never by email.
- A parent who has not agreed has no profile, so there is nothing to keep stars in.
- The Worker saves nothing about a child for a parent who has not accepted the current version of the consent text. A new version asks every parent again.
- **Tidak setuju** never changes the save on the device. A parent who agreed to an older version and declines a new one is signed out, and keeps the account and its stars. One tap by a child on that phone must never delete stars. Deleting stays possible with **Hapus akun**.
- When a parent who already has a profile is asked to agree to a newer text, that screen also has **Hapus akun**. It deletes the account without agreeing first, as in "Delete a child or an account".

### Stay signed in

- The session is in a cookie, and D1 keeps only a hash of it.
- It ends after 90 days without use. To save writes, the Worker moves the end at most once a day, and then sends the cookie again.
- Signing in again in a browser that already has a session deletes the old session.
- A browser with a session can sign in again only as the same parent. To use another Google account, sign out first.
- We accept one gap: when two returns from Google overlap in one browser, the later one wins. It takes one person with two accounts of their own within seconds, exposes no data of others, and the profile ID in the path keeps the stars apart.
- When a session has ended, the child goes on with the save on the device. If the save has a `profileId`, **Untuk orang tua** says that the parent needs to sign in again. Without one, it shows sign-in as to a guest.

A phone that is signed out may also have lost its account. Being signed out is never enough reason to clear a save.

```
-> GET /api/me says signed out                          E: offline -> escape: keep the save, ask next time
  -> the save has no profileId: remove larismanis.account
  -> POST /api/profiles/gone with the profileId  R: Db  E: TooMany, offline -> escape: keep the save, ask next time
    -> yes: the account was deleted, clear the save
      -> GET /api/me again; only if it says signed out, remove larismanis.account, as another tab may have signed in meanwhile
    -> no: the session only ended, keep the save
```

`POST /api/profiles/gone` needs no session. Profile IDs are random, and the answer is only yes or no.

### Join device progress with account progress

This happens when the parent has agreed and the save's `profileId` is not the account's profile. A save with the account's own `profileId` is already joined, and the game combines it without asking.

| Device | Account | The game |
|---|---|---|
| No stars | No stars | Asks nothing |
| Stars | No stars | Sends them, asks nothing |
| No stars | Stars | Gets them, asks nothing |
| Stars, none better than the account's | Stars | Uses the account's, asks nothing |
| Better stars | Stars | Asks once: combine, or use only the account's |

- The device has better stars when `merge()` would raise a result in the account: more stars on a stage, or a gold star.
- A save whose `profileId` is null belongs to a guest.
- A save with another `profileId` came from another account. The game always asks before it adds those stars, even when this account has no stars.
- Before that question, the game asks `POST /api/profiles/gone` for the profile of the save, once for each answer of `GET /api/me`. On a yes that account is deleted: the save is cleared and goes on as one without stars. Without a yes, the question comes.
- The question asks whether the stars belong to the same child, and shows the number of stars on each side: the sum of the stars of all stages. The email and **Keluar** stay on the card, as the parent may be signed in with the wrong account.
- The card comes by itself once in a visit, on the title or a map, and never over a shift, a story scene or the choosing screen. It comes only while there is a question. Once a card has shown the question, it does not come by itself again: the question is there when the parent opens the card, and the card comes by itself at the next start.
- An answer counts only for the save and the account that were shown. The game asks the server again first. When either changed since, nothing is removed, and the question comes with the new numbers or goes away.
- Both answers need internet. Without internet, or when the server fails, the save on the device stays as it was. After **Combine** it may already be joined, and then completely.
- **Combine** keeps the best of both.
- **Use only the account's** warns that the stars on this device will be removed, and asks once more. It then [clears the child's part of the save](database-design.md#what-gets-cleared), and takes the account's.
- Closing the game before an answer changes neither side. The question comes again next time.
- Until the join is done, the game sends nothing after a shift or a choice.

The choice of Bimo or Tala does not follow the table. The last choice that reaches the Worker wins, and no time of the choice is stored.

- The device sends the choice only when the child made it there and it was not sent yet. A guest's choice was never sent.
- A choice that the child makes while a request is on its way is newer than the answer, so it stays and goes next.
- When the device has nothing to send, it takes the account's choice.
- A choice from another account's save is sent only if the parent answers **Combine**. A choice that **Use only the account's** cleared is never sent.

### Send stars to the account

The save is always written on the device first. The account gets it after a passed shift, after a choice of Bimo or Tala, when the game starts and when the internet returns. The game never waits for the server. A choice made without internet waits with `playerToSend`.

```
-> a passed shift, a choice of Bimo or Tala, the game starts, or the internet returns
  -> the save is already on the device
  -> signed in, and the save is joined
  -> PUT /api/profiles/:id/progress    R: Api           E: offline, or the server fails -> escape: keep the save, send next time
                                                        E: SignedOut -> escape: keep the save, POST /api/profiles/gone, clear only on yes
                                                        E: NoConsent -> escape: keep the save
                                                        E: NotYourProfile -> escape: keep the save, POST /api/profiles/gone, clear only on yes
    -> the Worker keeps the best result and answers with the combined result
  -> merge() the answer into the save
```

- A guest's save is joined on the device before its stars are sent, so that after a lost answer they are this account's and the next parent who signs in is asked about them.
- The save then stays joined, also when the server refuses the request. It goes back to a guest's only when `POST /api/profiles/gone` says that the account is deleted, and nothing of the join can have been written: this visit made the join, no `PUT` of this phone may have been written since the save was last cleared, and the save has the same stars, and the same choice still to send, as the join left it. In every other case a deleted account takes the joined save.
- For that the save counts the `PUT`s that may have been written. The count goes up before a `PUT` leaves, and down when it is refused in so many words (`SignedOut`, `NoConsent` or `NotYourProfile`). A `PUT` that was saved, lost, given up by a reload or is still on its way stays counted, as it is not certain, and then the save is cleared. A refusal is sure: the Worker writes and reads its answer in one step, and after a try that D1 reported as failed it answers 503 instead.
- One request runs at a time. A change during a request makes one more afterwards. After an error the next shift, choice, start or return of the internet tries again, and no timer does.
- The device sends only the results that are better than the account's last answer in that visit, and no request when there is nothing to send.
- Sending the same stars twice changes nothing, so retries are safe.
- The profile ID is in the path. Stars of one account can then never land in another when the session changed meanwhile.
- The Worker refuses a stage that does not exist, and more than 3 stars.
- Settings, fails in a row and seen scenes stay on the device.
- The Worker trusts solo results. A child could fake their own stars, but there is no leaderboard, so nobody else is affected.

### Sign out

```
-> tap Keluar in Untuk orang tua
  -> PUT /api/profiles/:id/progress    R: Api           E: offline, or the server fails -> escape: stay signed in, change nothing, say why
                                                        E: SignedOut -> escape: POST /api/profiles/gone, clear only on yes, else say that the parent needs to sign in again
                                                        E: NoConsent -> escape: keep the save, show the consent screen
                                                        E: NotYourProfile -> escape: keep the save, POST /api/profiles/gone, clear only on yes
  -> POST /auth/signout                R: Api           E: offline, or the server fails -> escape: stay signed in, change nothing, say why
  -> clear the save on the device      R: SaveStore
```

- Clearing the save removes the child's stars, choice and the rest of [what gets cleared](database-design.md#what-gets-cleared). Sound, music and the timer setting stay.
- Without internet the game does not sign out, because stars that were not sent would be lost.
- Only a joined save is sent and cleared. A save that was never added to this account stays on the device.
- The save counts each time a sign-out or a deletion cleared it, as the sign-in mark cannot tell a new sign-in from the old one. What was asked of the server before the last clear brings nothing back. `GET /api/me` is then asked again, an answer that still waits to be used counts for nothing, and the answer of a `PUT` is ignored.

### Coming back to an invite

This waits for co-op.

An invite link is `/gabung/ABC234`. The friend's parent may need to sign in, accept the consent text and make a profile first.

- `/auth/google/start?code=ABC234` accepts only a valid `RoomCode`, never an address to return to. A link can therefore not send a parent to another website.
- The code travels in the same signed cookie as the state value and lives for 15 minutes.
- After sign-in, consent and choosing a profile, the client opens `/gabung/ABC234` again and knocks.
- If the code has closed in the meantime, the friend sees "Kodenya tidak ketemu" and the button for the map.

### Several profiles

This waits for co-op.

A parent can then create up to 5 profiles. The device remembers which profile is playing. Each child then has a nickname and a picture, besides the choice of Bimo or Tala. A nickname is two words that the child picks from our lists, and a parent's children each have a different one.

- First word: Kucing, Kelinci, Panda, Gajah, Jerapah, Koala, Penguin, Lebah, Kupu, Bebek, Rusa, Lumba, Donat, Bakpao, Klepon, Onde, Mangga, Pisang, Semangka, Nanas, Roket, Pelangi, Bintang, Awan.
- Second word: Ceria, Cepat, Hebat, Lucu, Pintar, Berani, Ramah, Riang, Gesit, Kuat, Manis, Tenang, Jenaka, Rajin, Lincah, Sabar, Baik, Santai, Kreatif, Tangguh, Mungil, Ajaib, Kompak, Semangat.

The lists are in `packages/protocol`, and the Worker checks both words. Two families can have the same nickname.

The picture is one of eight: `oyen`, `donat`, `apel`, `bola`, `payung`, `kelapa`, `pisang` and `bajaj`. The Worker checks it, and no image is stored. Players join only by code or invite link, or later a friend invite. There is no matching with strangers and no open chat.

### Delete a child or an account

A parent does this alone, under Pengaturan, then Untuk orang tua. Nobody has to approve it, and it cannot be undone. This step deletes only the whole account. Deleting one child waits for co-op.

The child plays on a device that holds the parent's session. So deleting needs a new Google sign-in, from the last 10 minutes. Between a child and the deletion are four taps: **Untuk orang tua**, **Hapus akun**, **Lanjut** and **Hapus akun** on the last question. The last two are on a card that says what will be lost. Between them is Google's choice of account, which may ask for no password.

```
-> tap Hapus akun
  -> say what will be lost                              "Jangan hapus" comes first, and "Lanjut" goes on
  -> keep the profile ID for the way back               R: sessionStorage
  -> sign in with Google again         R: GoogleAuth    E: cancelled -> escape: nothing is deleted
    -> only the same parent gets a new sign-in          E: another Google account -> escape: nothing is deleted
  -> ask once more, and only a tap there goes on        "Jangan hapus" comes first
  -> DELETE /api/me?profileId=         R: Db            E: SignInTooOld -> escape: nothing is deleted
                                                        E: SignedOut -> escape: POST /api/profiles/gone, yes means deleted
                                                        E: NotYourProfile -> escape: POST /api/profiles/gone, yes means deleted, else ask who is signed in
                                                        E: DbFailed -> retry x2, then escape: 503
                                                        E: 503 or no answer -> escape: keep the save, say that no word came
    -> one statement: delete the parent of this session, if signed in during the last 10 minutes and the named profile is theirs
  -> clear the cookie and the joined save on this phone, and open the title
```

- The game calls `DELETE /api/me` only when the same parent came back from Google, and only after the tap on the last question. With another Google account, the first parent stays signed in.
- The profile ID for the way back is in `sessionStorage`, so it belongs to one tab. Every start of the game takes it out, and so does an ordinary sign-in. A page load, a page that came back or a tab left open for 10 minutes deletes nothing.
- `DELETE /api/me` names the profile that the parent was asked about, and the Worker deletes no other. Another tab may have signed in as another parent meanwhile.
- While the last question waits, the game sends no stars.
- Once the request has left, the game says that nothing was deleted only when the server said so. A 503, a lost connection, and a second try that gets no word from the server all say that there is no word yet.
- Back from Google, a parent who is not signed in to that profile hears that nothing was deleted only after `POST /api/profiles/gone` said no, as an earlier try or another phone may have deleted the account. A yes says that it is deleted, and clears the joined save. Without a clear answer the game says that there is no word yet.
- Deleting removes the parent, every session, the profile and all stars in one statement.
- The parent can sign up again later. It is a new account without stars.
- Clearing the save removes the same things as signing out. It happens only when the save is joined to the deleted profile. Stars on this phone that were never added to the account are a guest's, so they stay.
- **Other phones** clear their save the next time they are online and ask `POST /api/profiles/gone`, as in "Stay signed in" and "Join device progress with account progress". A joined save is cleared whole, with the stars that it had not sent yet. A session that only ended must never cost a child their stars.

With co-op, a parent can also delete one child. The save is then cleared only if it belongs to that child. **A co-op shift on another phone** runs to its end. Nothing is saved for the deleted child, and the other child keeps their stars. Before the next shift, the Room checks that both profiles still exist. A deleted child then counts as a player who tapped Leave.

## 6. Co-op rooms

Co-op comes after sign-in and the cloud save. All of this section waits for it. It also brings several profiles for one parent, and their nicknames and pictures.

### Room states

| State | What is happening | Next |
|---|---|---|
| `waiting` | The host is alone | A friend knocks: `knocking` |
| `knocking` | The host sees the friend's nickname and avatar | Accept: `ready`. Decline: `waiting`. |
| `ready` | Both players choose jobs and tap Ready | `playing` |
| `playing` | A shift is running | Finished: `result`, or `closed` if the host tapped Leave during it. Someone loses the connection or pauses: `paused`. Someone taps Leave: Oyen takes the seat, still `playing`. |
| `paused` | Time is stopped for up to 30 seconds | Every seat has a child or Oyen: `playing`. Too late, and one child is still there: Oyen takes the empty seat, `playing`. Both away for 2 minutes: `closed`. |
| `result` | Stars are shown and saved | Play again, with jobs swapped: `ready`. If the friend left during the shift: `waiting`. |
| `closed` | The code no longer works | None |

A room closes when:

- the host taps Leave outside a shift
- the host is away for 2 minutes outside a shift
- nothing happens for 10 minutes outside a shift
- both players are away for 2 minutes during a shift, or both tap Leave, and nothing is saved
- the host tapped Leave during a shift, and that shift is over

Losing the connection is not the same as leaving. The host may open WhatsApp to send the invite link, and the phone can then drop the connection. The room must still be there when the friend taps the link.

If the friend taps Leave outside a shift, or is away for 2 minutes, the room goes back to `waiting`. A player who disconnects or turns the phone also loses their Ready mark.

The pause button means the same as turning the phone. The player who tapped it is away until they tap Continue, and Oyen takes their seat after 30 seconds. The other player cannot end that pause earlier.

A player who taps Leave during a shift gives their seat to Oyen at once and cannot come back in that shift. If the other child is away at that moment, the shift stays paused. Both players still get the result.

### Jobs

Each player sees only their own station, so neither can finish a customer alone.

| | Player A: items | Player B: money |
|---|---|---|
| Sees | Items, prices and bags | Prices A sends, the number pad and the cash drawer |
| Job | Check items, send prices, pack bags | Keep track of prices, enter the total, take the money, give change |
| Math | Multiples of one item, packing up to 10, and discounts | Adding and subtracting |

- A taps each item three times: show the price, send it, put the item in the bag.
- The jobs swap after every shift, so both children practice both kinds of math.
- The host taps a stage and **Main bareng**, then shows a code and **Kirim link**. The friend opens the link, or taps **Gabung** on the title. The host answers with **Boleh masuk** or **Bukan temanku**. The screens say "kode" and never "kamar", because "kamar" is a bedroom.
- **Keluar** asks once more, because the other child would play on with Oyen.
- A co-op shift has no Ulangi. After the result both can tap **Main lagi**, and the jobs swap.

Quick messages replace chat. A message stays for 2 seconds beside the sender's face.

| Message | Meaning | Mostly used by |
|---|---|---|
| "Kirim lagi, dong!" | Send the last price again | B |
| "Pelan dulu, ya!" | Slow down | Both |
| "Tunggu sebentar!" | Wait a moment | Both |
| "Antre panjang!" | There is a long queue | A |
| "Siap!" | Ready | Both |
| "Mantap!" | Nice | Both |

### Open a room

```
-> POST /api/rooms { profileId, stageId }
  -> check session and profile owner   R: Db          E: SignedOut, NotYourProfile -> escape: 401 or 403
  -> check the stage is open           R: Db          E: StageLocked -> escape: 409
  -> rate limit                        R: RateLimiter E: TooMany -> escape: 429
  -> make a room code                  R: SecureRandom
  -> Room.open(code, host, stage)      R: RoomNs      E: CodeTaken -> retry x3 with a new code
                                                      E: RpcFailed -> retry x2, then escape: 503
```

### Join a room

```
-> WebSocket /ws/rooms/:code?profile=...
  -> check the Origin header                          E: WrongOrigin -> escape: 403
  -> check session, owner and consent  R: Db          E: SignedOut, NotYourProfile, NoConsent -> escape: 401 or 403
  -> rate limit code guesses           R: RateLimiter E: TooMany -> escape: 429
  -> pass the socket to the Room       R: RoomNs      E: RoomNotFound, RoomFull -> escape: close with a reason
-> the Room asks the host
  -> admit or decline
```

- Only one friend can knock at a time.
- The two players may be siblings under one parent, but they need different profiles.
- Both players may have chosen the same child, such as two Talas. The nickname tells them apart.
- A second connection from the same profile replaces the first one.
- A Room writes nothing to storage until `open()`. Guessing codes then leaves no empty Rooms behind.

### Play

```
-> the player finishes an action
  -> the client runs apply() and draws the result at once
  -> the client sends act { id, action }
-> the Room receives it
  -> decode the message                R: Schema      E: BadMessage -> escape: ignore, close after 10 in a minute
  -> skip it if id <= the last id from this player
  -> apply(shift, seat, action, now)   R: Clock       E: Rejected -> escape: tell only this player
  -> save the shift and the last id    R: RoomStorage E: StorageFailed -> die: the Room restarts from the last save
  -> set the alarm, if it changed      R: Alarm
  -> send stepped to both players      R: Sockets     E: socket closed -> escape: treat as a disconnect
```

The Room saves after every action. Cloudflare can clear an idle Room's memory [after about 10 seconds](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/), and a child may need longer than that to add three prices. The sockets stay open, and the Room reads the shift back on the next message.

### Keep both screens the same

`stepped` holds the action, its sequence number and the Room's time. It does not hold the new state. Each client runs the same function and gets the same result, so messages stay small.

1. The client keeps the last state confirmed by the Room, plus its own actions still waiting for an answer.
2. When `stepped` arrives, it updates the confirmed state, then runs the waiting actions on top.
3. If a sequence number is missing, it sends `sync` and gets a full snapshot.

A connection can drop after the Room accepted an action but before the client heard about it. These rules stop one tap from counting twice, or from being ignored:

1. Each player numbers their actions: 1, 2, 3 and so on. The Room remembers the last number it handled for each player, also when it rejected the action.
2. After a reconnect, the client waits for the snapshot before it sends anything. The snapshot holds the player's last number.
3. The client drops waiting actions up to that number and sends the rest again, in order.
4. After a page reload, the client continues from that number. It never starts at 1 again.

Both sides must run the same rules. The client sends its rules version when it connects. If it differs from the Room's version, the client reloads to get the new game.

### Deadlines, pauses and disconnects

```
-> alarm fires                         R: Clock, Alarm
  -> expire everything due at now
  -> save, set the next alarm, send stepped
-> socket closes, or a phone turns to portrait
  -> pause(shift, now)
  -> set the alarm for 30 seconds
-> a player returns
  -> send a snapshot, give their seat back
  -> every seat has a child or Oyen: count down 3 seconds, resume()
  -> a seat is still empty: stay paused
-> the 30 seconds end
  -> one child is there: giveSeatToOyen() for the empty seat, resume()
  -> nobody is there: stay paused, close after 2 minutes
```

Oyen never plays alone. A shift runs only while at least one child is there. The 30 seconds and the 2 minutes do not start again when a player comes and goes during the same pause.

A player who comes back later gets their seat back from Oyen. Both players still get the result.

### Finish a shift

```
-> the shift ends
  -> outcome(shift)
  -> failed: show "Tomorrow we try again!", save nothing
  -> passed: write one row for each player to the outbox, in the same transaction as the result
-> send results to D1                  R: Db          E: DbFailed -> retry from the alarm, 10 seconds up to 1 hour apart
  -> delete the outbox row
```

The players see their stars at once, even if D1 is slow. Writing a result twice is safe, because progress only keeps the best.

A closed Room deletes all its storage once the outbox is empty.

### Messages

Every message is an Effect Schema type in `packages/protocol/src/room.ts`. The Room and the client import the same two schemas, `ToRoom` and `FromRoom`, to write and read messages. Neither side calls `JSON.parse` or builds a message by hand.

We do not use Effect RPC here. The Room must be able to sleep between messages with its sockets open, so it handles each message on its own and keeps nothing important in memory.

| Client to Room | Meaning |
|---|---|
| `hello { rulesVersion }` | First message |
| `admit`, `decline` | The host answers a knock |
| `pickSeat { seat }`, `ready` | Before a shift |
| `chooseStage { stageId, timer }` | Host only, between shifts. `timer` turns no-timer mode on or off for both. |
| `act { id, action }` | A game action |
| `say { bubble }` | One of `again`, `slow`, `wait`, `queue`, `ready`, `nice`. Never text. One every 2 seconds; the Room drops the rest. |
| `pause`, `resume` | The phone turned, or the pause button |
| `sync` | Ask for a snapshot |
| `leave` | Leave the room, also during a shift |

| Room to client | Meaning |
|---|---|
| `snapshot { seq, now, room, lastActionId }` | The full state, and the last action number the Room handled from this player |
| `lobby { ... }` | Who is here, seats and ready marks |
| `stepped { seq, at, seat, actionId, action }` | An accepted action or a deadline |
| `rejected { actionId, reason }` | Undo this action |
| `said { seat, bubble }` | Show a bubble |
| `paused { until }`, `resumed { at }` | Stop or start time |
| `finished { outcome }` | Stars |
| `closed { reason }` | The room ended |

## 7. Services

Each dependency is an Effect service. The program stays the same everywhere, and only the implementation changes.

| Service | Production | Local dev | Tests | Comes with |
|---|---|---|---|---|
| `Db` | D1 | Local D1 | In-memory SQLite | Sign-in |
| `GoogleAuth` | Google | Dev sign-in, or Google | Fixed identity | Sign-in |
| `RateLimiter`, `SignInLimiter` | Cloudflare binding | Same, in workerd | Always allow, or always refuse | Sign-in |
| `SecureRandom` | Web Crypto | Web Crypto | Fixed values | Sign-in |
| `Clock` | Real time | Real time | `TestClock` | Sign-in |
| `RoomStorage` | Object SQLite | Object SQLite in workerd | In-memory SQLite | Co-op |
| `Sockets` | Hibernation API | Same, in workerd | Recorded messages | Co-op |
| `Alarm` | Object alarm | Same, in workerd | Recorded time | Co-op |
| `RoomNs` | Object binding | Same, in workerd | Fake Room | Co-op |
| `Observe` | Does nothing | Does nothing | Writes each Room step, to compare with the TLA+ model | Co-op |

The same graph runs in tests, shown here for a Room, which waits for co-op:

```
production
-> room.act                            R: RoomStorage (object SQLite), Clock, Alarm, Sockets

tests
-> room.act                            R: RoomStorage (memory), TestClock, Alarm (recorded), Sockets (recorded)
```

## 8. Where we check data

Data is checked once, where it enters. Code inside can then trust its types.

| Entry point | Checked with |
|---|---|
| HTTP bodies, URLs and responses | The shared contract, on both sides |
| Socket messages, both ways | The shared message schemas |
| Google's response | A schema in `GoogleAuth` |
| D1 and Room rows | Row schemas. A bad row is our bug, so it dies. |
| Environment variables | Effect `Config`, when the Worker starts |
| Solo save in the browser | A small hand-written check, so solo play does not load Effect |

## 9. HTTP API and the shared contract

### One contract, two sides

The HTTP API is defined once, in `packages/protocol`, with Effect's `HttpApi`. The Worker implements that definition. The web client is derived from it. Nobody writes a URL, a `fetch` call or a response type by hand.

```
packages/game        stages, actions, rules. Plain TypeScript.
  -> packages/protocol    the contract. Schemas only, no logic.
    -> apps/worker        HttpApiBuilder: one handler for each endpoint
    -> apps/web           HttpApiClient: the client is derived
```

| File in `packages/protocol/src` | Holds | Comes with |
|---|---|---|
| `ids.ts` | Branded IDs, and `StageId` built from the stage list in `packages/game`. `RoomCode` waits for co-op. | Sign-in |
| `errors.ts` | Every error the client can receive, each with its HTTP status | Sign-in |
| `api.ts` | Endpoints, groups, and the sign-in middleware as a definition only | Sign-in |
| `dev.ts` | `DevApi`, a separate contract for `/auth/dev`. The Worker adds it only in local dev. | Sign-in |
| `room.ts` | `ToRoom` and `FromRoom` messages | Co-op |

### The contract

The examples for the contract, the Worker and the client open a room, which waits for co-op. Sign-in and the cloud save follow the same pattern.

```ts
export class StageLockedError extends Schema.TaggedError<StageLockedError>()(
	"StageLockedError",
	{ stageId: StageId },
	{ httpApiStatus: 409 },
) {}

export const OpenRoom = HttpApiEndpoint.post("open", "/api/rooms", {
	payload: Schema.Struct({ profileId: ProfileId, stageId: StageId }),
	success: Schema.Struct({ code: RoomCode }),
	error: [NotYourProfileError, StageLockedError, RateLimitedError, ServiceUnavailableError],
})

export const Rooms = HttpApiGroup.make("rooms").add(OpenRoom).middleware(SignedIn)
export const LarisApi = HttpApi.make("LarisApi").add(Account, Profiles, Rooms)
```

### The Worker

```ts
export const RoomsLive = HttpApiBuilder.group(LarisApi, "rooms", Effect.fn(function* (handlers) {
	const rooms = yield* RoomService
	return handlers.handle("open", Effect.fn("rooms.open")(function* ({ payload }) {
		const parent = yield* CurrentParent
		return yield* rooms.open(parent.parentId, payload)
	}))
}))
```

- `SignedIn` reads the session cookie and provides `CurrentParent`. The contract holds its name and its error. The code that reads D1 stays in the Worker.
- A handler calls a service and returns. It does not parse JSON or choose a status code.
- Each service turns `DbFailed` and other internal errors into an error from the contract. An internal error can never reach the client by mistake, because the handler would not compile.

### The client

```ts
export class LarisClient extends Context.Service<LarisClient>()("LarisClient", {
	make: (baseUrl: string) => HttpApiClient.make(LarisApi, { baseUrl }),
}) {}

// What every call handles the same way, and so all that a call may leave open.
type ApiCall<A> = Effect.Effect<A, HttpClientError.HttpClientError | Schema.SchemaError | ServiceUnavailableError, LarisClient>

// The one way a call runs. It holds the time limit and the shared handlers.
const run = <A, B>(call: ApiCall<A>, troubled: (trouble: Trouble) => B) => {
	const handled: Effect.Effect<A | B> = call.pipe(
		Effect.timeout(limit),
		Effect.catchTags({ /* ServiceUnavailableError, SchemaError, HttpClientError, TimeoutError */ }),
		Effect.provide(layer),
	)
	return Effect.runPromise(handled)
}

// A call handles the errors of its own endpoint.
const me = () =>
	run(
		askMe.pipe(
			Effect.map((account) => ({ show: "signedIn" as const, account })),
			Effect.catchTags({ SignedOutError: () => Effect.succeed({ show: "signedOut" as const }) }),
		),
		(show) => ({ show }),
	)
```

Every call to the API goes through `run`, which takes only an `ApiCall`. A forgotten error of an endpoint then stops the build. Without this type, it would only travel on to the screen, because `Effect.runPromise` accepts any error. The type of `handled` stops the build when a shared handler is missing.

### What the compiler catches

I built a small version of this with Effect `4.2.2`: one contract, one handler, one derived client. The tests passed for a success and for three errors. Then I made these mistakes on purpose, and each one stopped the build:

| Mistake | Where the build stops |
|---|---|
| Rename a field in a request or a response | Worker and client |
| Add an endpoint without a handler | Worker |
| Return an error that is not in the contract | Worker |
| Send a plain string as a `ProfileId` | Client |
| Add an error and forget it in the client | Client, because of `ApiCall` |
| Remove a shared handler | Client, because of the type of `handled` |
| Add an action to `packages/game` and forget its schema | `packages/protocol` |

The last one comes with co-op. It needs a small type check in `room.ts`, because `packages/game` has no dependencies and defines `Action` without a schema.

### Rules

- `packages/protocol` imports only `effect` and `packages/game`. It has no database code, no secrets and no handlers, because its code goes to the browser.
- `apps/web` and `apps/worker` never import each other. Only a test may use both.
- No `fetch("/api/...")` in `apps/web`. A lint rule blocks it.
- No file that solo play loads imports `packages/protocol`. The CI size limit catches this.
- Errors are specific, such as `StageLockedError`. No general `NotFoundError` or `BadRequestError`.
- An error carries data, not text for the player. The client chooses the words, in the player's language.

### Old clients

The compiler checks one version of the code. It cannot see a phone that still has yesterday's client open while the Worker is new.

- Add new fields and endpoints first. Remove old ones in a later release.
- If a response cannot be read, the client offers to reload the game.
- In a room, `rulesVersion` already does this check.

### Not in the contract

The Google sign-in routes are browser redirects, and `/ws/rooms/:code` is a socket that waits for co-op. The Worker adds them as plain routes. Their paths are constants in `packages/protocol`, so both sides still share them.

Sign-out is an endpoint of the contract, `POST /auth/signout`, because the web client writes no `fetch` by hand. It answers 204 also without a session.

### Routes

Sign-in and the cloud save have these routes, and no others:

| Route | Does |
|---|---|
| `GET /auth/google/start` | Starts sign-in |
| `GET /auth/google/callback` | Finishes sign-in, and sends the browser back to the game |
| `POST /auth/signout` | Ends the session, and answers 204 also without one |
| `POST /auth/dev` | Local sign-in. Does not exist on a deployed stage. |
| `GET /api/me` | The parent's email, whether consent is needed, and the profile with its choice and stars, or none |
| `POST /api/consent` | Accepts a version of the consent text, and creates the profile |
| `DELETE /api/consent` | **Tidak setuju** |
| `PUT /api/profiles/:id/progress` | Takes stars and, when the child chose on this device, the choice. Keeps the best, and answers with the combined result. |
| `POST /api/profiles/gone` | Tells a phone whether the profile of its save was deleted |
| `DELETE /api/me` | Deletes the account that has the named profile. Needs a sign-in from the last 10 minutes. |
| `GET /privasi` | The privacy page. A plain page without the game. |
| `GET /ketentuan` | The terms. A plain page without the game. |

These routes wait for co-op:

| Route | Does |
|---|---|
| `POST /api/profiles` | Creates another child profile |
| `PATCH /api/profiles/:id` | Changes the nickname or the picture |
| `DELETE /api/profiles/:id` | Deletes a profile. Needs a recent sign-in. |
| `POST /api/rooms` | Opens a room |
| `GET /ws/rooms/:code` | Joins a room |
| `GET /gabung/:code` | The invite link. Serves the client, which reads the code. |

## 10. Safety and limits

- The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`. D1 stores only a hash of its token.
- Every request that changes data, and every socket, must come from our own origin. This includes `POST /auth/signout` and every `DELETE`.
- The Room learns who a player is from the Worker, never from the message itself.
- Logs hold IDs and error names. They never hold tokens, emails or Google IDs, and in co-op no nicknames or room codes.
- The address of the Google callback holds a code and the state. So Cloudflare keeps no log for each request, and removes the query string from the addresses in its logs.

| Limit | Value |
|---|---|
| Sign-in | 10 starts and 10 returns from Google a minute for each address |
| Checks for a deleted profile | 10 a minute for each address |
| Child profiles | 1 for each parent. Up to 5 with co-op. |
| New rooms, with co-op | 5 a minute for each parent |
| Join attempts, with co-op | 10 a minute for each parent |
| Socket messages, with co-op | 20 a second for each player |

These are starting values. Adjust them after testing.

## 11. Decisions made here

| Decision | Reason |
|---|---|
| Sign-in and the cloud save come out before co-op | Stars that follow a child to another phone are useful on their own |
| Playing needs no account | A child can start at once, and we store nothing about a guest |
| One profile for each parent, for now | Nobody has to choose who is playing. Co-op and the save on the device need the profile's ID already. |
| Consent is asked at sign-in, and creates the profile | No star can reach the database before a parent agrees |
| Two saves are combined, never overwritten | A child never loses a star that the account has |
| The last choice of Bimo or Tala that reaches the Worker wins | The choice is only a picture, so we do not store when it was made |
| A phone that is only signed out keeps its save | A session that ended must not cost a child their stars |
| **Tidak setuju** never deletes an account that has agreed before | One tap by a child must never delete stars |
| The profile ID is in the progress path | Stars of one account can never land in another when the session changed |
| The Room saves after every action | An idle Room can lose its memory while a child is thinking |
| Clients receive actions, not states | Small messages, and one set of rules everywhere |
| The web client is derived from the same contract that the Worker implements | A change on one side stops the build on the other |
| The Room remembers the last action number of each player | A tap that is sent again after a lost connection must not count twice |
| Losing the connection never closes a room at once | A host who switches to WhatsApp to share the link would lose the room |
| Two co-op players may be the same child | The choice is only a picture, so nobody has to give up their favorite |
| The choice is saved with the profile | A child who signs in on a new phone finds the same stars and the same child |
| The opening plays when no child is chosen | One saved value answers both questions, so they can never disagree |
| Open stages are calculated | Nothing can get out of step, and the co-op rule needs no extra code |
| Money is a small number with no unit | Children add small numbers, and there is no new word or conversion to learn |
| Coins on the tray stay on the player's screen | Only the finished change matters to the rules, and co-op sends fewer messages |
| Packing mistakes and wrong taps on the shelf are counted apart from sums | They help Nenek choose when to point, and never cost a star |
| The waiting queue loses patience at half speed, and stops while the player cannot switch | Both meters would otherwise be unfair to a child who is still counting |
| An order in World 5 has one discount | An order then has at most three sums, and the child learns one rule at a time |
| In co-op the items player solves the discount | It is the same job as working out the price of several of the same item, and the money player still does all the adding |
| The profit report is part of the shift, but not of the outcome | It is practice and story. A child who cannot do it should not lose a star that they already earned. |
| A price in shells is kept apart from `Money` | Only `Money` can be paid or given as change, so shells can never end up in the drawer |
| A rush is part of the shift from the start | Both co-op clients and the Room agree on it without an extra message |
| Leaving is final for that shift | Oyen can start at once, and the other child never waits for someone who chose to go |
| The pause button is the same as turning the phone | One rule to build and to check, and nobody can block a friend's game for long |
| The timer can stop during a shift, but not start | A child who wants calm gets it at once, and a clock never appears by surprise |
| After sign-in the Worker sends the browser only into the game. Co-op keeps a room code, not an address. | A link cannot lead to another website, and an invite works after sign-in |
| Deleting works at once, without approval or an undo period | It is simple and honest, and only stars are lost |
| No record of each shift | Keeping the best result makes retries safe, and we store less about children |
| Both clients receive the full shift | Simpler code. A child who opens developer tools could see hidden prices, but nobody else is harmed. |

## 12. Open questions

1. Is a Google sign-in plus a consent page enough proof of a parent's consent? A Google account holder can be 13. Sign-in does not wait for the answer.
2. Should Oyen's answers count toward stars after a player leaves? This design assumes yes, so the remaining player is not punished.
3. Is a new Google sign-in enough to stop a child from deleting the account? On a phone that is already signed in to Google, Google may only ask which account to use. Test this in step 2, and add a second check for adults if a child can get through.
4. How do the two queues work in co-op? The World 4 screens are for solo only. This design assumes that the items player chooses who is next and looks up missing prices.
5. Do existing games or trademarks use the name Laris Manis? Check before launch.
