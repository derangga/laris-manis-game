// The orders that Account.tla found to break a promise, on the real account.ts and save.ts
// (docs/formal-verification.md, section 4). A `test.failing` fails as long as the code allows its
// order. Once it is fixed, it turns red: then make it a `test`, and follow the skill verify-account.
import { expect, test } from "bun:test";
import { createPhone } from "./phone";
import type { Step } from "./phone";

// `t1 Shift s1` is the step Shift in the first tab, as Account.tla names it.
const run = async (...steps: ReadonlyArray<string>) => {
  const phone = createPhone();
  for (const step of steps.flatMap((line) => line.split(", "))) {
    const [action = "", ...params] = step.split(" ");
    await phone.step([action, ...params] satisfies Step);
  }
  return phone;
};

const SIGN_IN_A = "ToGoogle t1, Back t1 A, Serve t1, Hear t1";
const SIGN_IN_B = "ToGoogle t1, Back t1 B, Serve t1, Hear t1";
// The three steps of the Worker, and its answer.
const SAVED = "Serve t1, Serve t1, Serve t1, Hear t1";
// "Keluar" with nothing left to send.
const SIGN_OUT = "TapSignOut t1, Serve t1, Hear t1";
// The second tab asks who is signed in. Its answer is slow.
const SLOW_ANSWER = [SIGN_IN_A, "Shift t1 s1", SAVED, "Trigger t2, Serve t2"];
const GUEST = { prof: "guest", stars: [] };

test("without a bad order, a star goes to the account, and a sign-out clears the phone", async () => {
  const phone = await run("Shift t1 s1", SIGN_IN_A, SAVED, "TapSignOut t1, Serve t1, Hear t1");
  expect(phone.state()).toMatchObject({
    dev: { prof: "guest", stars: [] },
    acct: { a1: { stars: ["s1"] } },
  });
});

test.failing("StarsStayInTheirAccount: deleted between the write and its answer", async () => {
  const phone = await run(
    "Shift t1 s1",
    SIGN_IN_A,
    // The Worker writes the star, another phone deletes the account, and the answer is "not yours".
    "Serve t1, Serve t1, OtherPhoneDeletes, Serve t1, Hear t1",
    // "Gone", and the next parent signs in.
    "Serve t1, Hear t1, Serve t1, Hear t1",
    SIGN_IN_B,
    SAVED,
  );
  expect(phone.state().acct.b1?.stars).toEqual([]);
});

test.failing("StarsStayInTheirAccount: another tab sent the stars of a refused join", async () => {
  const phone = await run(
    "Shift t1 s1",
    SIGN_IN_A,
    // The session ends before the first PUT, which is refused. The first tab stays open.
    "SessionEnds, Serve t1, Hear t1, Serve t1, Hear t1",
    "ToGoogle t2, Back t2 A, Serve t2, Hear t2, Serve t2, Serve t2, Serve t2, Hear t2",
    "OtherPhoneDeletes, Trigger t1, Serve t1, Hear t1, Serve t1, Hear t1",
  );
  expect(phone.state().dev.stars).toEqual([]);
});

test("ClearedStaysCleared: an old answer after a sign-out and a tap on sign in", async () => {
  // The old answer is asked again.
  const phone = await run(...SLOW_ANSWER, SIGN_OUT, "ToGoogle t1, Hear t2, Serve t2, Hear t2");
  expect(phone.state().dev).toEqual(GUEST);
});

test("ClearedStaysCleared: an old answer after a deletion", async () => {
  const phone = await run(
    ...SLOW_ANSWER,
    "OtherPhoneDeletes",
    // The first tab hears of it and clears the save. Then the second tab gets its slow answer.
    "Shift t1 s2, Serve t1, Hear t1, Serve t1, Hear t1, Hear t2, Serve t2, Hear t2",
  );
  expect(phone.state().dev).toEqual(GUEST);
});

test("after an old answer, the parent who signs in again gets the stars", async () => {
  const phone = await run(
    ...SLOW_ANSWER,
    SIGN_OUT,
    "ToGoogle t1, Hear t2, Serve t2, Hear t2, Back t1 A, Serve t1, Hear t1",
  );
  expect(phone.state().dev).toEqual({ prof: "a1", stars: ["s1"] });
});

test("ClearedStaysCleared: an old answer on the card, behind a question", async () => {
  const phone = await run(
    "Shift t1 s1",
    SIGN_IN_B,
    SAVED,
    // The next parent signs in, and is asked about the stars of the first.
    "SessionEnds, OtherPhone t1 s2",
    SIGN_IN_A,
    "Serve t1, Hear t1",
    // "Gabungkan" in the first tab, whose answer is slow. The second tab takes the account's stars
    // instead, and signs out.
    "Choose t1 combine, Serve t1",
    "Trigger t2, Serve t2, Hear t2, Serve t2, Hear t2, Choose t2 useAccount, Serve t2, Hear t2",
    "TapSignOut t2, Serve t2, Hear t2, ToGoogle t2, Hear t1, Serve t1, Hear t1",
  );
  expect(phone.state().dev).toEqual(GUEST);
});

test("ClearedStaysCleared: an answer that waits while another account is asked about", async () => {
  const phone = await run(
    "Shift t1 s1",
    SIGN_IN_B,
    SAVED,
    "SessionEnds, OtherPhone t1 s2",
    SIGN_IN_A,
    "Serve t1, Hear t1",
    // The second tab has the account's answer, and asks whether the other account is deleted.
    "Trigger t2, Serve t2, Hear t2",
    // The first tab takes the account's stars and signs out.
    "Choose t1 useAccount, Serve t1, Hear t1",
    SIGN_OUT,
    "ToGoogle t1, Serve t2, Hear t2, Serve t2, Hear t2",
  );
  expect(phone.state().dev).toEqual(GUEST);
});

test("an old answer after a sign-out that cleared nothing is ignored too", async () => {
  // Stars on both sides, so the save stays a guest's and no clear is counted.
  const phone = await run(
    "Shift t1 s1, OtherPhone t1 s2",
    SIGN_IN_A,
    "Trigger t2, Serve t2",
    SIGN_OUT,
    "Hear t2",
  );
  expect(phone.state()).toMatchObject({ dev: { prof: "guest", stars: ["s1"] }, mark: false });
});

test("an answer that a clear of its own tab overtook is asked again", async () => {
  const phone = await run(
    "Shift t1 s1",
    SIGN_IN_A,
    SAVED,
    // The account is deleted on another phone, and the next parent signs in.
    "OtherPhoneDeletes",
    SIGN_IN_B,
    // The card asks who is signed in while the pass asks about the deleted account.
    "OpenCard t1, Serve t1 gone, Hear t1 gone",
    // Its answer was asked for before the clear, and it is asked again.
    "Serve t1 me, Hear t1 me, Serve t1 me, Hear t1 me",
  );
  expect(phone.state()).toMatchObject({ dev: { prof: "b1" }, tab: { t1: { known: "b1" } } });
  // "Keluar" works.
  await phone.step(["TapSignOut", "t1"]);
  await phone.step(["Serve", "t1"]);
  await phone.step(["Hear", "t1"]);
  expect(phone.state()).toMatchObject({ dev: GUEST, mark: false });
});

test("ClearedStaysCleared: a late answer to a save", async () => {
  // The Worker writes before the sign-out in the first run, and reads the request after it in the second.
  for (const written of [["Serve t2, Serve t2"], []]) {
    const phone = await run(
      SIGN_IN_A,
      "Shift t2 s1, Serve t2, Hear t2",
      ...written,
      // The first tab sends the star too, and signs out.
      "TapSignOut t1",
      SAVED,
      "Serve t1, Hear t1, ToGoogle t1, Serve t2, Hear t2",
    );
    // The mark of the new tap on sign in stays too.
    expect(phone.state()).toMatchObject({ dev: GUEST, mark: true });
  }
});
