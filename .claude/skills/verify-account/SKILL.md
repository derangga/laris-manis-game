---
name: verify-account
description: Check that a child's stars stay safe between the save on a phone, its open tabs and the parents' accounts. Use before and after any change to apps/web/src/account, apps/web/src/save, or to profiles.ts, account.ts, sessions.ts, sign-in.ts or auth-routes.ts in apps/worker/src, and when `bun run verify` or apps/web/test/phone.test.ts fails.
---

# Verify the account

`specs/Account.tla` is a TLA+ model of the cloud save: joining, sending, signing out, another parent, and "Hapus akun". everystate checks every order of events in it, up to the bounds below. The path is TLA+ only. The user chose everystate, so do not use the Java TLC.

Last confirmed against the code at commit `485cdba`.

## The promises

| Name | Promise | Harm if it breaks |
|---|---|---|
| `NoStarIsLost` | A star stays on the phone or in an account until the parent gives it up. | A child loses stars. |
| `StarsStayInTheirAccount` | The stars of one parent's account never go to another account without a question. | One family gets another child's stars. |
| `ClearedStaysCleared` | What "Keluar" or a deletion cleared from the phone stays away until that parent signs in again. | The next person on the phone sees the last child's save. |
| `StarsArrive` | When requests get answers, every star reaches the account without another tap. | A new phone does not have the stars. |

## Run it

```sh
nix develop -c bun run verify
```

It takes about four minutes on a 10-core Mac with 16 GB, and it needs about 8 GB. It runs three things: the co-op models (`specs/suite.json`), this model (`specs/account.json`), and random runs of the real code against this model. Run nothing heavy beside it, as a check stops after 300 seconds.

While you work, run the two fast parts. They take less than a minute:

```sh
nix develop -c bun apps/web/test/conform.ts
bun test apps/web/test apps/web/src/account apps/worker/src/progress.test.ts
```

Before you hand off, run the whole command.

## Does a change touch it?

List what changed since the last confirmed commit:

```sh
git diff --stat 485cdba -- apps/web/src/account apps/web/src/save apps/worker/src/profiles.ts apps/worker/src/account.ts apps/worker/src/sessions.ts apps/worker/src/sign-in.ts apps/worker/src/auth-routes.ts
```

| Code | In the model |
|---|---|
| `apps/web/src/account/account.ts`: `ask`, `heard`, `newsFor`, `lookUp`, `askAnew`, `askGone`, `lost`, `drop`, `pass`, `run`, `sync`, `signOut`, `combine`, `useAccount`, `toConfirm`, `deleteAccount`, `keep` | The operators and actions of the same meaning. Each has a comment with the name in the code. |
| `apps/web/src/account/join.ts`: `joinOf` | `JoinOf` |
| `apps/web/src/account/mark.ts` | `mark` |
| `apps/web/src/save/save.ts`: `latest`, `write`, `join`, `clearChild`, `clearDeleted`, `unjoin`, `replace` | `Latest`, `Write`, `SaveJoin`, `ClearChild`, `ClearDeleted`, `Unjoin`, `Replace` |
| `save.ts`: `cleared`, the count `clears` in the save | `Clearing`, which marks with `Overtaken` what is on its way or waits. `TooOld` then asks such a `me` again. |
| `save.ts`: `countPut`, `uncountPut`, the count `puts` in the save | `written` and `OnItsWay`, which `Drop` reads. `PutsAreCounted` off ignores them. |
| `apps/worker/src/profiles.ts`: the save | `PutReads`, `PutWrites`. `SaveIsOneBatch` off splits off `PutAnswers`. |
| `apps/worker/src/account.ts`: who is signed in, is it gone, delete | `ServeMe`, `ServeGone`, `ServeRemove` |
| `apps/worker/src/sessions.ts`, `sign-in.ts`, `auth-routes.ts` | `Back`, `ServeSignOut`, `SessionEnds` |

One action is one stretch of code without an `await`, or one D1 statement or batch. A new `await`, or a statement that moves in or out of a batch, changes the steps even if nothing else does.

## Which check reads which file

| Check | Reads the real client | Reads the real Worker | Reads the model |
|---|---|---|---|
| `specs/account.json` | no | no | yes |
| `apps/web/test/conform.ts` | yes | no | yes |
| `apps/web/test/phone.test.ts` | yes | no | no |
| `apps/worker/src/progress.test.ts` | no | yes | no |

The Worker in `apps/web/test/phone.ts` is written by hand, from the files above. After a change to the Worker, change `phone.ts` and the model with it. No check does that for you.

## The checks in account.json

| Config | Must end |
|---|---|
| `Account.cfg` | ok. One tab, two sign-ins, one failed request, a star from another phone, deletion. |
| `Account.tabs.cfg` | ok. As above with two tabs, one sign-in, no failed request and no star from another phone. |
| `Account.arrive.cfg` | ok. `StarsArrive`. |
| `Account.no….cfg` | It fails. Each switches off one guard of the code, and breaks the promise that its first line names. `MarkOvertakes` has none: `ClearOvertakes` catches every order of it that breaks a promise. The test "an old answer after a sign-out that cleared nothing" in `phone.test.ts` guards it. |
| `Account.reach….cfg` | It fails. Each proves that the model gets to a state that matters. |

`Account.run.cfg` is for `conform.ts`.

## Known bugs

None. When you find one that stays for now, add an `Account.found….cfg` that fails and a `test.failing` in `phone.test.ts` that replays it. Once it is fixed, make it a `test`, and turn the config into a `no` config that switches the fix off.

## When something fails

Read every result with the `anak-intern:statechart` skill. Where that skill uses the Java TLC, use the output of everystate, which prints the same trace. To see one trace, in `specs/`:

```sh
nix develop -c everystate -workers auto -Xmx8g -config Account.noPutsAreCounted.cfg Account.tla
```

| What failed | What it means |
|---|---|
| A test of the real code | A bug in the code. |
| A config that must end ok breaks a promise | Replay the trace: write its steps as a test in `phone.test.ts`, in the same words. If a step cannot happen there, the model is wrong. If all can, it is a bug in the code. |
| A config stops at its timeout or runs out of memory | Blocked, not passed. Close what else is running and try again. |
| `conform.ts` | The code did what the model does not allow. It prints the seed, the steps and the line. Either the change broke the code, or you meant it and the model needs the same change. |
| A `no…` or `reach…` config ends ok | The check can no longer fail. Stop and ask the user. |

Report a bug with its steps in the words of the code. Do not weaken a promise or the model to make a check pass, and do not change the game's code for it unless the user asks.

## Bounds

Ask the user before you change a bound, the timeout, `SameTabs` or `TriggersThatCount`.

| Bound | What it leaves out |
|---|---|
| Two tabs with one sign-in, or one tab with two | Two parents on two tabs, in every order. That ran out of memory at 12 GB. `conform.ts` runs it at random, and compares it with the model but not with the promises. |
| No failed request with two tabs, one with one tab | More lost answers in one visit. |
| One star on the phone, and one from another phone in `Account.cfg` only. `StarsArrive` has two and none. | With two tabs, a star that another phone earns at the same time. |
| No page reload | A reload in the middle. `conform.ts` does reload. |
| `StarsArrive` with one tab, no deletion and no failed request | That stars arrive after a failure. The next trigger has to send them. |
| 300 seconds and 8 GB for each check | |

The model has no number for the clears or the PUTs: a clear marks what it overtook and forgets each join, and `written` with `OnItsWay` says whether the count of PUTs is over 0. It also leaves out consent, the choice of Bimo or Tala (`playerToSend`), a full or blocked `localStorage`, being offline, a D1 batch that is written but reported as failed (`progress.test.ts` has it), real time, and two tabs that write `localStorage` at the same instant.

## After a change you meant

1. Change the model first, then the code, then `phone.ts` if a request changed.
2. For a new guard, add a constant and an `Account.no….cfg` that switches it off, and see it fail.
3. Run the whole command.
4. Move the commit in this file, in both places, only once you have read the changed code against the model.
