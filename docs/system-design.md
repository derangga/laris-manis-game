# Laris Manis: system design

Draft 17, 24 December 2026. Read [the tech stack](tech-stack.md) first. Tables and queries are in [the database design](database-design.md). To run the game, see [local development](local-development.md). The co-op rules in section 6 are checked with TLA+, see [formal verification](formal-verification.md).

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
| D1 | Parents, sessions, child profiles, progress | Accounts and co-op |

If the server is down, children can still play solo, because a service worker keeps the game's files on the device after the first visit. See section 4.

### How to read the call graphs

Each step starts with `->`. Steps inside it are indented. `R:` is what a step needs. `E:` is how it can fail and what we do about it:

- retry: the problem is temporary, so try again
- escape: return something else useful, such as a clear message
- die: our own code is wrong, so stop and log it

The graphs shorten error names. `StageLocked` in a graph is `StageLockedError` in the code.

## 2. Shapes

IDs are branded types, so one kind of ID cannot be used as another.

| Shape | What it is |
|---|---|
| `ParentId`, `ProfileId`, `ShiftId` | Random IDs with a prefix: `pa_`, `pr_`, `sh_` |
| `RoomCode` | 6 characters from 29 that are easy to tell apart. Also the Room's name. |
| `StageId` | World and stage, such as `1-3` |
| `Money` | An amount of game money. A small whole number, 0 or more, with no unit. |
| `Seat` | `items` or `money` |
| `Customer` | Items, prices, payment, patience deadline, progress, misses for each sum and for the change. In World 3 also the trays, the boxes and the packing misses. From World 4 also which items are scanned. In World 4 also which price is missing, and the wrong taps on the shelf. In World 5 also the discount, `half` or `free`, and whether the customer is part of a rush. In World 6 also the percentage of an item, which items are in boxes, and which price is in shells. |
| `Line` | One sum of an order. In World 3: pieces × price, or the last sum that adds two lines. In World 4: pieces × price first, then the last answer + the next price. In World 5: price : 2, or the pieces to pay for and then those pieces × price, and after that the last answer + the next price. In World 6: the part that comes off, the new price, shells : 5, full boxes × price, loose pieces × price, and running totals. |
| `Shift` | Everything about one stage being played: mode, customers, misses, clock. In 4-3 and 4-4 also the two queues. In 5-3 also the state of the rush: before, now or over. In World 6 also the profit report, once the shift is passed. |
| `Report` | World 6 only. What the largest order sold for, its cost, and the misses on the profit. |
| `Action` | One finished thing a player did |
| `Outcome` | Customers served, wrong first tries for totals and change together, stars, gold star |
| `Progress` | Best stars and gold star for each stage of one player |
| `Player` | `bimo` or `tala`, the child that the player chose. Only the screens use it. `packages/game` does not know it. |

Solo has one player who holds both seats. This keeps the rules the same in both modes.

## 3. Game rules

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
- The client sets `guided` when the stage teaches something new and the player has no star on it. The proposal lists these stages. While the guided customer is there, only their own actions move the shift. Deadlines start when they leave.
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

### Payment and change in World 2

| Stage | Customer pays | Total | Patience |
|---|---|---|---|
| 2-1 | 10 | 3 to 9 | 45 seconds |
| 2-2 | 20 | 5 to 19 | 45 seconds |
| 2-3 | 10 or 20 | 3 to 9 with a 10, 5 to 19 with a 20 | 25 seconds |
| 2-4 | 10 or 20 | 3 to 9 with a 10, 5 to 19 with a 20 | 25 seconds |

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
- The new customer of a stage always comes first. In 6-4 the first five are Kak Konten, Bos Cilik, Teh Syal, Pak Dalang and Bli Selancar.
- In 6-4 one cloth falls from the sign for each customer served. The sign is drawn from that number, so nothing extra is stored.
- The totals were checked on 240,000 generated orders in the playable screens.

### Profit report

A passed shift in World 6 ends with one more sum, before the stars.

- The report uses the largest order that counts as served. The cost is two thirds of it, rounded to ten: `Math.round(sold * 2 / 30) * 10`. The profit is 14 to 165.
- It has no deadline. It counts its own misses, and grandma helps in the same three steps.
- It never changes the stars, and the client can work out `outcome(shift)` before it.
- The ticket to the next city is only a picture. Nothing is stored.
- A failed shift has no report.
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

The total and the change each count their own misses, so the change starts with three fresh tries. If grandma showed either answer, the customer does not count as served. After wrong change, the tray empties.

In Worlds 3 to 6 each line counts its own misses, so every line starts with three fresh tries. Packing misses are counted apart. They never affect the stars or whether the customer counts as served. After three, Nenek points to a tray that still leads to a full box. Lookup misses in 4-4 work the same way: after three, Nenek points to the right item on the shelf.

### Time

- Patience, arrivals, Oyen's moves and the end of the shift are all deadlines. `nextDeadline()` returns the earliest one.
- `pause()` stops time. `resume()` moves every deadline later by the length of the pause.
- A customer leaves 1 second after the patience meter looks empty. A slightly late tap on a slow connection then still counts.
- No-timer mode has no patience and no shift clock. The shift ends after the target plus two customers.

### Stars

| Result | Rule |
|---|---|
| Failed | Fewer customers served than the minimum |
| 1 star | Reached the minimum |
| 2 stars | Reached the target |
| 3 stars | Reached the target, with at most one answer wrong on the first try. Totals and change count together. In Worlds 3 to 6 all lines of one order count as one answer. The profit report never counts. |
| Gold star | 3 stars and no mistakes |

### Open stages

We calculate open stages from progress and never store them.

- Stage 1-1 is always open.
- A stage opens when the stage before it has at least 1 star.
- The first stage of a new world also needs 6 stars from the world before it. A player with 6 stars who has not passed the boss stage sees "Lulus 1-4 dulu" on the map, or "Lulus 2-4 dulu", "Lulus 3-4 dulu", "Lulus 4-4 dulu" and "Lulus 5-4 dulu" in the next worlds.
- World 6 is the last world. Its gate says "Lulus 6-4 dulu", and needs no 6 stars. After 6-4 it is the button "Pulang", which plays the ending again.
- The client plays the ending the first time 6-4 gets a star. It knows this from the progress before and after the shift, so nothing extra is stored.
- The savings jar shows the stars of one world. It is calculated from progress too.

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
  -> draw the new state                R: Renderer    E: graphics context lost -> retry: rebuild the graphics
  -> play sounds                       R: Audio       E: no audio -> escape: play in silence
-> finish the shift
  -> outcome(shift)
  -> merge into saved progress         R: SaveStore   E: storage full or blocked -> escape: keep it in memory, tell the player
  -> if signed in, send progress       R: Api         E: offline -> retry: when the connection is back
```

Solo code uses plain functions and Solid signals. It does not load Effect.

The shift pauses when the page is hidden, the phone turns to portrait, or the player taps pause. A "3, 2, 1" countdown plays before it continues.

A solo shift is kept only in memory. If the child closes or reloads the page, or taps Ulangi or Peta, the shift is gone. It is not a fail and changes nothing in the save.

### Without internet

- A service worker keeps the files for the title, the map, World 1 and the fonts after the first visit. It keeps the files of another world when the player first opens it, and a new version fetches them again.
- It never answers `/api`, `/auth` or `/ws`. These always go to the network.
- A new version loads in the background and takes over the next time the game opens. When a world does not download, "Coba lagi" on that card activates a waiting version and reloads at once, unless the game is open in a second tab. It never reloads a running shift. File names contain a hash, so old and new files cannot mix.
- A co-op room that needs a newer version shows "Muat ulang". That reload activates the waiting version first.
- `manifest.webmanifest` sets the name, the icons, `display: fullscreen` and `orientation: landscape`.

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
- From step 2, the choice is saved in the child's profile, under the parent's account. After signing in on a new phone, the child sees the same stars and the same Bimo or Tala.
- If the phone is offline, the choice stays in the save and goes to the account later. The newest choice wins.
- "Lewati" skips the pictures, but not the choice.
- The face button on a map opens the choice again. Going back keeps the old child. "Lihat cerita" plays the opening and returns to the choice.
- The choice changes only the pictures. It never changes a shift, stars or open stages.

### Two fails in a row

The browser counts fails in a row for each stage. After two, grandma offers a normal shift without a timer, or a longer shift with more patient customers. Both can earn stars, and the help lasts for one shift. The count stays on the device, because it does not matter anywhere else.

## 5. Accounts

### Sign in and give consent

```
-> GET /auth/google/start?code=ABC234
  -> keep the room code, if there is one R: Schema     E: not a room code -> escape: ignore it
  -> rate limit                        R: RateLimiter E: TooMany -> escape: 429
  -> make state and PKCE values        R: SecureRandom
-> GET /auth/google/callback
  -> check state                                      E: BadState -> escape: back to the start page
  -> swap the code for an identity     R: GoogleAuth  E: network -> retry x2, then escape: "try again"
  -> find or create the parent         R: Db          E: DbFailed -> retry x2, then escape: 503
  -> create a session                  R: Db, SecureRandom
-> consent page, if this parent has not accepted the current version
  -> POST /api/consent                 R: Db
-> create a child profile
  -> POST /api/profiles                R: Db          E: NoConsent, TooManyProfiles, BadNickname -> escape: clear message
```

A parent can create up to 5 profiles. The device remembers which profile is playing.

### Coming back to an invite

An invite link is `/gabung/ABC234`. The friend's parent may need to sign in, accept the consent text and make a profile first.

- `/auth/google/start` accepts only a valid `RoomCode`, never an address to return to. A link can therefore not send a parent to another website.
- The code travels in the same signed cookie as the state value and lives for 15 minutes.
- After sign-in, consent and choosing a profile, the client opens `/gabung/ABC234` again and knocks.
- If the code has closed in the meantime, the friend sees "Kodenya tidak ketemu" and the button for the map.

The child plays on a device that holds the parent's session. So deleting a profile or account needs a Google sign-in from the last 10 minutes.

### Join device progress with account progress

When a parent first picks a profile on a device, the client offers to add the stars saved on that device. The Worker keeps the best result for each stage. Sending the same progress twice changes nothing, so retries are safe.

If the parent accepts and the profile has no chosen child yet, the choice on the device goes along with the stars. If the parent declines, for example because the stars belong to a sibling, the child chooses for themselves.

The Worker trusts solo results. A child could fake their own stars, but there is no leaderboard, so nobody else is affected.

### Delete a child or an account

A parent does this alone, under Pengaturan, then Untuk orang tua. Nobody has to approve it, and it cannot be undone.

```
-> tap Hapus for one child, or Hapus akun
  -> say what will be lost, and ask once more
  -> sign in with Google again         R: GoogleAuth  E: cancelled -> escape: nothing is deleted
  -> check it is the same parent, signed in during the last 10 minutes
                                       R: Db          E: SignInTooOld, OtherParent -> escape: nothing is deleted
  -> DELETE /api/profiles/:id or DELETE /api/me
                                       R: Db          E: DbFailed -> retry x2, then escape: 503
  -> clear the save on this phone      R: SaveStore
  -> after Hapus akun: clear the cookie and open the title
```

- Deleting an account removes the parent, every session, every child and all stars in one statement.
- The parent can sign up again later. It is a new account without stars.
- Clearing the save removes the stars, the fails in a row, the chosen child and the profile ID. Sound, music and the timer setting stay. After deleting one child, the save is cleared only if it belongs to that child.

**Other phones** clear their save the next time they are online:

- If the parent is still signed in there, `GET /api/me` no longer lists the child.
- If the session is gone, the client asks `POST /api/profiles/gone` whether its profile still exists. A session that only expired must never cost a child their stars, so being signed out is not enough reason to clear anything.
- `POST /api/profiles/gone` needs no session. Profile IDs are random, and the answer is only yes or no.

**A co-op shift on another phone** runs to its end. Nothing is saved for the deleted child, and the other child keeps their stars. Before the next shift, the Room checks that both profiles still exist. A deleted child then counts as a player who tapped Leave.

## 6. Co-op rooms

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

| Service | Production | Local dev | Tests |
|---|---|---|---|
| `Db` | D1 | Local D1 | In-memory SQLite |
| `RoomStorage` | Object SQLite | Object SQLite in workerd | In-memory SQLite |
| `Sockets` | Hibernation API | Same, in workerd | Recorded messages |
| `Alarm` | Object alarm | Same, in workerd | Recorded time |
| `RoomNs` | Object binding | Same, in workerd | Fake Room |
| `GoogleAuth` | Google | Dev sign-in, or Google | Fixed identity |
| `RateLimiter` | Cloudflare binding | Same, in workerd | Always allow, or always refuse |
| `SecureRandom` | Web Crypto | Web Crypto | Fixed values |
| `Clock` | Real time | Real time | `TestClock` |
| `Observe` | Does nothing | Does nothing | Writes each Room step, to compare with the TLA+ model |

The same graph runs in tests:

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

| File in `packages/protocol/src` | Holds |
|---|---|
| `ids.ts` | Branded IDs, `RoomCode`, and `StageId` built from the stage list in `packages/game` |
| `errors.ts` | Every error the client can receive, each with its HTTP status |
| `api.ts` | Endpoints, groups, and the sign-in middleware as a definition only |
| `room.ts` | `ToRoom` and `FromRoom` messages |
| `dev.ts` | `DevApi`, a separate contract for `/auth/dev`. The Worker adds it only in local dev. |

### The contract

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
	make: HttpApiClient.make(LarisApi, {
		baseUrl: location.origin,
		transformClient: HttpClient.timeout("10 seconds"),
	}),
}) {
	static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(FetchHttpClient.layer))
}

type ApiCall<A> = Effect.Effect<A, HttpClientError.HttpClientError | Schema.SchemaError, LarisClient>

export const openRoom: (profileId: ProfileId, stageId: StageId) => ApiCall<OpenRoomView> = Effect.fn("openRoom")(
	function* (profileId, stageId) {
		const client = yield* LarisClient
		return yield* client.rooms.open({ payload: { profileId, stageId } })
	},
	Effect.map((room) => ({ show: "room" as const, code: room.code })),
	Effect.catchTags({
		StageLockedError: (e) => Effect.succeed({ show: "locked" as const, stageId: e.stageId }),
		// one line for each other error in the contract
	}),
)
```

Every call to the API has the type `ApiCall`. It allows only a network problem or an unreadable response to be left over. Without this type, a forgotten error does not stop the build. It only travels on to the screen.

### What the compiler catches

I built a small version of this with Effect `4.2.2`: one contract, one handler, one derived client. The tests passed for a success and for three errors. Then I made these mistakes on purpose, and each one stopped the build:

| Mistake | Where the build stops |
|---|---|
| Rename a field in a request or a response | Worker and client |
| Add an endpoint without a handler | Worker |
| Return an error that is not in the contract | Worker |
| Send a plain string as a `ProfileId` | Client |
| Add an error and forget it in the client | Client, because of `ApiCall` |
| Add an action to `packages/game` and forget its schema | `packages/protocol` |

The last one needs a small type check in `room.ts`, because `packages/game` has no dependencies and defines `Action` without a schema.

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

The Google sign-in routes are browser redirects, and `/ws/rooms/:code` is a socket. The Worker adds them as plain routes. Their paths are constants in `packages/protocol`, so both sides still share them.

### Routes

| Route | Does |
|---|---|
| `GET /auth/google/start`, `GET /auth/google/callback` | Sign in |
| `POST /auth/signout` | End the session |
| `GET /api/me` | Parent, profiles and progress |
| `POST /api/consent` | Accept the current consent text |
| `POST /api/profiles` | Create a child profile |
| `PATCH /api/profiles/:id` | Change nickname, avatar, or the choice of Bimo or Tala |
| `DELETE /api/profiles/:id` | Delete a profile. Needs a recent sign-in. |
| `PUT /api/profiles/:id/progress` | Merge progress, keeping the best |
| `POST /api/rooms` | Open a room |
| `GET /ws/rooms/:code` | Join a room |
| `GET /gabung/:code` | The invite link. Serves the client, which reads the code. |
| `GET /privasi` | The privacy page. A plain page without the game. |
| `DELETE /api/me` | Delete the account. Needs a recent sign-in. |
| `POST /api/profiles/gone` | Tells a signed-out phone whether its profile was deleted |
| `POST /auth/dev` | Local sign-in. Does not exist on a deployed stage. |

## 10. Safety and limits

- The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`. D1 stores only a hash of its token.
- Every write request and socket must come from our own origin.
- The Room learns who a player is from the Worker, never from the message itself.
- Logs hold IDs and error names. They never hold nicknames, emails or room codes.

| Limit | Value |
|---|---|
| Sign-in requests | 10 a minute for each address |
| New rooms | 5 a minute for each parent |
| Join attempts | 10 a minute for each parent |
| Checks for a deleted profile | 10 a minute for each address |
| Socket messages | 20 a second for each player |
| Child profiles | 5 for each parent |

These are starting values. Adjust them after testing.

## 11. Decisions made here

| Decision | Reason |
|---|---|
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
| Sign-in keeps a room code, not an address | An invite works after sign-in, and a link cannot lead to another website |
| Deleting works at once, without approval or an undo period | It is simple and honest, and only stars are lost |
| No record of each shift | Keeping the best result makes retries safe, and we store less about children |
| Both clients receive the full shift | Simpler code. A child who opens developer tools could see hidden prices, but nobody else is harmed. |

## 12. Open questions

1. Is a Google sign-in plus a consent page enough proof of a parent's consent? A Google account holder can be 13. Check the regulation before step 2.
2. Should Oyen's answers count toward stars after a player leaves? This design assumes yes, so the remaining player is not punished.
3. Is a new Google sign-in enough to stop a child from deleting the account? On a phone that is already signed in to Google, Google may only ask which account to use. Test this in step 2, and add a second check for adults if a child can get through.
4. How do the two queues work in co-op? The World 4 screens are for solo only. This design assumes that the items player chooses who is next and looks up missing prices.
