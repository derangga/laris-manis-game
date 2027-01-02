// The orders that Account.tla found to break a promise, on the real account.ts and save.ts
// (docs/formal-verification.md, section 4). A new one is a `test.failing` until it is fixed, as the
// skill verify-account says.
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
// The two steps of the Worker, and its answer.
const SAVED = "Serve t1, Serve t1, Hear t1";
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

test("StarsStayInTheirAccount: deleted between the write and its answer", async () => {
  const phone = await run(
    "Shift t1 s1",
    SIGN_IN_A,
    // The Worker writes the star and answers in one step, then another phone deletes the account.
    "Serve t1, Serve t1, OtherPhoneDeletes, Hear t1",
    // The next visit hears of it, is told "gone", and the next parent signs in.
    "Reload t1, Serve t1, Hear t1, Serve t1, Hear t1",
    SIGN_IN_B,
  );
  expect(phone.state()).toMatchObject({
    dev: { prof: "b1", stars: [] },
    acct: { b1: { stars: [] } },
  });
});

// A tab's PUT is refused, and it is told that its account is not deleted.
const REFUSED = "Serve t1, Hear t1, Serve t1, Hear t1";
// The same for the first PUT of the first tab, after the session ended. The tab stays open.
const REFUSED_JOIN = ["Shift t1 s1", SIGN_IN_A, "SessionEnds", REFUSED];
// Another phone deletes the account, and the first tab is told "gone".
const DELETED = "OtherPhoneDeletes, Trigger t1, Serve t1, Hear t1, Serve t1, Hear t1";
const KEPT = { prof: "guest", stars: ["s1"] };
// Both tabs have the same join on its way.
const SENT_TWICE = ["Shift t1 s1", SIGN_IN_A, "Trigger t2, Serve t2, Hear t2"];

test("StarsStayInTheirAccount: another tab sent the stars of a refused join", async () => {
  const phone = await run(
    ...REFUSED_JOIN,
    "ToGoogle t2, Back t2 A, Serve t2, Hear t2",
    SAVED.replaceAll("t1", "t2"),
    DELETED,
  );
  expect(phone.state().dev).toEqual(GUEST);
});

test("a star stays when both tabs' PUTs were refused", async () => {
  const phone = await run(
    ...SENT_TWICE,
    "SessionEnds, Serve t1, Serve t2, Hear t1, Hear t2",
    "Serve t1, Hear t1, Serve t2, Hear t2",
    DELETED,
  );
  expect(phone.state().dev).toEqual(KEPT);
});

test("StarsStayInTheirAccount: one PUT refused, and the other saved", async () => {
  const phone = await run(
    ...SENT_TWICE,
    SAVED.replaceAll("t1", "t2"),
    "SessionEnds",
    REFUSED,
    DELETED,
  );
  expect(phone.state().dev).toEqual(GUEST);
});

test("one PUT refused, and the other lost, on its way or reloaded: cleared, as not certain", async () => {
  for (const other of [["Fail t2, Hear t2"], [], ["Reload t2"]]) {
    const phone = await run(...SENT_TWICE, ...other, "SessionEnds", REFUSED, DELETED);
    expect(phone.state().dev).toEqual(GUEST);
  }
});

test("a star that never reached the deleted account stays, after two refused PUTs", async () => {
  const phone = await run(
    ...REFUSED_JOIN,
    // The second tab signs in again and sends nothing. The first tab sends once more.
    "ToGoogle t2, Back t2 A, Trigger t1, Serve t1, Hear t1",
    "SessionEnds",
    REFUSED,
    DELETED,
  );
  expect(phone.state().dev).toEqual(KEPT);
});

test("StarsStayInTheirAccount: another tab sends between two refusals", async () => {
  const phone = await run(
    ...REFUSED_JOIN,
    // The first tab hears who is signed in only after the second tab's PUT wrote the star.
    "ToGoogle t2, Back t2 A, Trigger t1, Serve t1",
    "Serve t2, Hear t2, Serve t2, Serve t2, Hear t1",
    "SessionEnds",
    REFUSED,
    DELETED,
  );
  expect(phone.state().dev).toEqual(GUEST);
});

test("StarsStayInTheirAccount: a join from before a clear is not taken back", async () => {
  const phone = await run(
    ...REFUSED_JOIN,
    // The second tab sends the star and signs out. Signed in again, it only takes the star back.
    "ToGoogle t2, Back t2 A, Serve t2, Hear t2",
    SAVED.replaceAll("t1", "t2"),
    SIGN_OUT.replaceAll("t1", "t2"),
    "ToGoogle t2, Back t2 A, Serve t2, Hear t2",
    DELETED,
  );
  expect(phone.state().dev).toEqual(GUEST);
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
  for (const [early, late] of [
    [["Serve t2, Serve t2"], "Hear t2"],
    [[], "Serve t2, Hear t2"],
  ] as const) {
    const phone = await run(
      SIGN_IN_A,
      "Shift t2 s1, Serve t2, Hear t2",
      ...early,
      // The first tab sends the star too, and signs out.
      "TapSignOut t1",
      SAVED,
      "Serve t1, Hear t1, ToGoogle t1",
      late,
    );
    // The mark of the new tap on sign in stays too.
    expect(phone.state()).toMatchObject({ dev: GUEST, mark: true });
  }
});
