# Laris Manis: formal verification

Draft 3, 1 January 2027. This document explains what we check with TLA+, what we found, and how it fits in the project. The rules come from [the system design](system-design.md).

## 1. The idea in short

A test checks the cases we think of. A model checker checks every order of events in a small model of the design. That is what we need for co-op, where phones disconnect, messages get lost and the Room restarts at any moment.

| Part | Choice |
|---|---|
| Language for the models | TLA+ |
| Model checker | [everystate](https://github.com/mattzcarey/everystate), version `0.4.14`, pinned |
| Install | A dev dependency from npm. No Java. |
| Where the models live | `specs/` in the repo |

everystate reads normal TLA+ files and follows the output of TLC, the standard checker. It is new: the first version on npm is from November 2026. If we ever doubt a result or the project stops, we can run the same files with TLC.

## 2. What we check, and with what

| Question | Tool |
|---|---|
| Can events happen in an order that breaks a promise? | TLA+ and everystate |
| Does the running Room follow the model? | `everystate conform`, on logs from our tests |
| Are prices, totals, change and boxes right for every seed? | Property tests with `bun test` |
| Does one function do its job? | Unit tests with `bun test` |
| Does it work in a real browser? | Playwright |

We do not model the sums, the stars or the open stages. They depend on numbers, not on the order of events, so property tests suit them better. Solo play also needs no model, because nothing else can interrupt it.

## 3. The three models

Each model has a few rules that we can switch off. With all rules on, it must pass. With any one rule off, it must fail. This proves that the check can catch the mistake.

| Model | Covers | States checked |
|---|---|---|
| `Room.tla` | Joining, Ready, pausing, Oyen, leaving also during a shift, closing | 153 |
| `Sync.tla` | One player's taps, lost connections, page reloads | 457 |
| `Save.tla` | Lost Room memory, the outbox, stars in D1 | 2,400 |

All 12 checks ended as expected: 3 passed with every rule on, and 9 failed with one rule off. Together they take less than a second. The settings for each check are the `.cfg` files in [`specs/`](../specs), and [`suite.json`](../specs/suite.json) lists them.

### Promises in Room.tla

| Promise | Meaning |
|---|---|
| `OyenNeverPlaysAlone` | A shift runs only while at least one child is there |
| `EverySeatIsFilled` | Each seat has a child or Oyen while a shift runs |
| `OneOwnerPerSeat` | A child and Oyen never hold the same seat |
| `OnlyAdmittedFriends` | Nobody plays before the host accepts them |
| `DropNeverClosesRoom` | A lost connection alone never closes the room |
| `NoRoomWithoutHost` | When the host left during a shift, the friend is never stuck in a room without a host |
| `EveryPauseEnds` | A paused shift always continues or closes |

### Promises in Sync.tla

| Promise | Meaning |
|---|---|
| `EachTapCountsOnce` | One tap never counts twice |
| `TapsStayInOrder` | Taps count in the order the child made them |
| `NoTapIsForgotten` | Every tap counts in the end, unless the page was reloaded before the Room answered |

### Promises in Save.tla

| Promise | Meaning |
|---|---|
| `SeenIsSaved` | The players never see something that the Room can forget |
| `StarsNeverDrop` | Stars in D1 never go down |
| `StarsArrive` | The best stars of each player reach D1 in the end |

## 4. What we found

The models showed five gaps in the system design. All five are now fixed there.

| What could happen | Rule we added |
|---|---|
| Both children lose the connection. After 30 seconds Oyen takes both seats and finishes the shift with nobody there. | Oyen takes a seat only while one child is still there |
| Both children lose the connection and one comes back. The shift continues with an empty seat. | A shift continues only when every seat has a child or Oyen |
| The host opens WhatsApp to send the invite link, and the phone drops the connection. The room closes, and the link no longer works. | Losing the connection is not leaving. The room waits 2 minutes. |
| A child types a wrong total and the connection drops. The phone sends the answer again, and it counts as two mistakes. | The Room remembers the last action number of each player and skips repeats |
| A child reloads the page, and their action numbers start at 1 again. The Room takes new taps for old ones and ignores them. | After a reload, numbering continues from the number in the snapshot |

The first two came straight from the rules as written. In the other three, the design did not say what should happen, and the obvious choice was wrong.

Draft 2 added leaving during a shift. The model showed that the room must close after that shift when the host is the one who left. The pause button needed no new rule, because it is the same as turning the phone.

Three rules we already had are also confirmed: save before sending, write the result and the outbox together, and keep the best stars.

## 5. What the models leave out

A pass covers the model, not the code and not the whole game.

- Sync uses 3 taps and 2 lost connections. I also ran it with 5 and 3. Save uses 2 shifts, and I also ran it with 3.
- Time is not measured. A timer can fire at any moment when it is allowed to. The models do not check that 30 seconds is really 30 seconds.
- `Sync.tla` follows one player. The Room handles one message at a time, so two players cannot change the state at the same moment.
- `Sync.tla` does not lose the Room's memory. `Save.tla` checks that part. The last action numbers must therefore be saved with every action.
- Sign-in, consent and D1 queries are not modeled.
- The rules inside a shift, such as patience and two queues, are not modeled yet. See section 8.

## 6. How to run it

```sh
bun run verify            # all models, with every rule on and with each one off
bunx --bun everystate specs/Room.tla
bunx --bun everystate -config specs/Room.noOyenNeedsPlayer.cfg specs/Room.tla
```

`bun run verify` runs `everystate test specs/suite.json`. The suite says how each check must end. A model that should fail but passes also stops CI.

When a check fails, it prints the shortest path to the problem. Read that path as a story first. Then decide if the design is wrong or if the model allows something that cannot happen. Never weaken a promise to make it pass.

## 7. Check the real code too

A correct design can still be built wrong. In tests, the Room writes one line for each step, with the names from the model:

```json
{"action":"Disconnect","params":["friend"],"state":{"status":"paused"}}
{"action":"SeatTimeout","state":{"status":"playing","oyen":["friend"]}}
{"action":"Back","params":["friend"],"state":{"status":"playing","oyen":[]}}
```

Then `everystate conform` checks that the model allows this run. I tried it with two short logs written by hand. It accepted the correct one, and it found the exact line where Oyen kept a seat after the child came back.

- An Effect service named `Observe` writes the lines. In production it does nothing.
- The lines say `host` and `friend`. They never hold a nickname, profile ID or room code.
- `bun run verify:runs` checks the logs from the Room tests and the Playwright tests.

## 8. When to use it

| Step | Work |
|---|---|
| 0 and 1. Renderer and solo | Nothing. Property tests cover the rules. |
| 2. Sign-in and the cloud save | No model. Tests with `bun test` cover sign-in, consent and the D1 queries. |
| 3. Co-op, before writing the Room | Add `bun run verify` to CI. The models and their configs are already in `specs/`. |
| 3. Co-op, with the Room | Add `Observe` and `bun run verify:runs` |
| 3. Co-op, the shared shift | Write `Shift.tla`: two children work on two customers at once, while patience runs out and Oyen takes over |
| 4. World 4 in co-op | Add the two queues to `Shift.tla`, once we decide who chooses the next customer |

Change the model first when you change a rule about joining, pausing, sending or saving. Then change the code.
