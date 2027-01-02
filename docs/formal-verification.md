# Laris Manis: formal verification

Draft 4, 2 January 2027. This document explains what we check with TLA+, what we found, and how it fits in the project. The rules come from [the system design](system-design.md).

## 1. The idea in short

A test checks the cases we think of. A model checker checks every order of events in a small model of the design. That is what we need for the account, where two tabs, another phone and a slow answer meet in any order, and for co-op, where phones disconnect, messages get lost and the Room restarts at any moment.

| Part | Choice |
|---|---|
| Language for the models | TLA+ |
| Model checker | [everystate](https://github.com/mattzcarey/everystate), version `0.4.14`, pinned |
| Install | Comes with `nix develop`. No Java. |
| Where the models live | `specs/` in the repo |

everystate reads normal TLA+ files and follows the output of TLC, the standard checker. It is new: the first version on npm is from November 2026. If we ever doubt a result or the project stops, we can run the same files with TLC.

## 2. What we check, and with what

| Question | Tool |
|---|---|
| Can events happen in an order that breaks a promise? | TLA+ and everystate |
| Does the real code follow the model? | `everystate conform`, on random runs of the account code, and later on logs from the Room |
| Are prices, totals, change and boxes right for every seed? | Property tests with `bun test` |
| Does one function do its job? | Unit tests with `bun test` |
| Does it work in a real browser? | Playwright |

We do not model the sums, the stars or the open stages. They depend on numbers, not on the order of events, so property tests suit them better. Solo play also needs no model, because nothing else can interrupt it.

## 3. The four models

`Account.tla` checks code that exists. The other three check co-op, which nobody has built yet.

Each model has a few rules that we can switch off. With all rules on, it must pass. With any one rule off, it must fail. This proves that the check can catch the mistake. `MarkOvertakes` in `Account.tla` is the one rule without such a check: `ClearOvertakes` now catches every order of it that breaks a promise, and a test in `phone.test.ts` guards the rest.

| Model | Covers | States checked |
|---|---|---|
| `Account.tla` | The save on a phone, two tabs, the accounts, signing out, "Hapus akun" | 9 million |
| `Room.tla` | Joining, Ready, pausing, Oyen, leaving also during a shift, closing | 153 |
| `Sync.tla` | One player's taps, lost connections, page reloads | 457 |
| `Save.tla` | Lost Room memory, the outbox, stars in D1 | 2,400 |

All 12 checks of co-op ended as expected: 3 passed with every rule on, and 9 failed with one rule off. Together they take less than a second. [`suite.json`](../specs/suite.json) lists them.

All 17 checks of the account ended as expected too: 4 passed, 8 failed with one rule off, 2 failed on the bugs in section 4, and 3 show that the model reaches the states that matter. They take about four minutes. [`account.json`](../specs/account.json) lists them. The settings for each check are the `.cfg` files in [`specs/`](../specs).

### Promises in Account.tla

| Promise | Meaning |
|---|---|
| `NoStarIsLost` | A star stays on the phone or in an account until the parent gives it up |
| `StarsStayInTheirAccount` | The stars of one account never go to another without a question |
| `ClearedStaysCleared` | What "Keluar" or a deletion cleared stays away until that parent signs in again |
| `StarsArrive` | Every star reaches the account without another tap, when requests get answers |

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

### In the code of the account

The code keeps `NoStarIsLost`, `ClearedStaysCleared` and `StarsArrive`. It breaks `StarsStayInTheirAccount` in two rare orders, which are issue #178. Players cannot sign in yet, so neither affects the solo release. Tests in `apps/web/test/phone.test.ts` replay each one.

| What can happen | Why |
|---|---|
| A parent signs in, and the Worker writes the child's stars. Before it reads them back for its answer, the parent deletes the account on another phone. The stars stay on this phone as a guest's, and go to the next parent who signs in, without a question. | The write and the read in `profiles.ts` are two steps. The answer "not yours" then sounds as if nothing was written, and `drop()` takes the join back. |
| The session ends before the first tab has sent its stars. A second tab signs in and sends the same ones. The account is deleted. The first tab keeps the stars as a guest's. | `drop()` only knows what its own tab has sent. |

An idea for a fix, which the model accepts: `drop()` takes a join back only if it knows that none of its stars reached the account.

A third order broke `ClearedStaysCleared` and is fixed (issue #179). A second tab asked who is signed in, and the answer was slow. Meanwhile the first tab signed out and someone tapped sign in again, or it heard that the account was deleted. The old answer then brought the last child's save back, as only a missing sign-in mark told of a sign-out. The save now counts its clears, and what was asked for before the last one counts for nothing.

### In the design of co-op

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
- `Account.tla` has two tabs with one sign-in, or one tab with two sign-ins. Two tabs with two parents need more than 12 GB. It leaves out consent, the choice of Bimo or Tala, a full `localStorage` and being offline.
- The rules inside a shift, such as patience and two queues, are not modeled yet. See section 8.

## 6. How to run it

```sh
nix develop               # has everystate
bun run verify            # all models, and random runs of the account code. About four minutes.
everystate specs/Room.tla
everystate -config specs/Room.noOyenNeedsPlayer.cfg specs/Room.tla
```

`bun run verify` runs `suite.json`, `account.json` and `apps/web/test/conform.ts`. The suites say how each check must end. A model that should fail but passes stops the command too. CI does not run it.

For a change to the account, use the skill `verify-account` in `.claude/skills`. It says which code each check covers.

When a check fails, it prints the shortest path to the problem. Read that path as a story first. Then decide if the design is wrong or if the model allows something that cannot happen. Never weaken a promise to make it pass.

## 7. Check the real code too

A correct design can still be built wrong.

For the account, `apps/web/test/conform.ts` runs the real `account.ts` and `save.ts` in two tabs, 500 times with 50 random steps, and everystate checks that the model allows each run. The Worker in it is written by hand. The tests of the real Worker are in `apps/worker/src`.

For co-op, in tests, the Room writes one line for each step, with the names from the model:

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
| 2. Sign-in and the cloud save | `Account.tla`, before and after a change to the account or the save. Tests with `bun test` cover consent and the D1 queries. |
| 3. Co-op, before writing the Room | Add `everystate test specs/suite.json` to CI. The models and their configs are already in `specs/`. |
| 3. Co-op, with the Room | Add `Observe` and `bun run verify:runs` |
| 3. Co-op, the shared shift | Write `Shift.tla`: two children work on two customers at once, while patience runs out and Oyen takes over |
| 4. World 4 in co-op | Add the two queues to `Shift.tla`, once we decide who chooses the next customer |

Change the model first when you change a rule about joining, pausing, sending or saving. Then change the code.
