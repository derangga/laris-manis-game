// The orders that Account.tla found to break a promise, on the real account.ts and save.ts
// (docs/formal-verification.md, section 4). Each one fails as long as the code allows it. Once it is
// fixed, `test.failing` turns red: then make it a `test`, and follow the skill verify-account.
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

test.failing(
  "ClearedStaysCleared: an old answer after a sign-out and a tap on sign in",
  async () => {
    const phone = await run(
      SIGN_IN_A,
      "Shift t1 s1",
      SAVED,
      // The second tab asks who is signed in. Its answer is slow.
      "Trigger t2, Serve t2",
      "TapSignOut t1, Serve t1, Hear t1, ToGoogle t1, Hear t2",
    );
    expect(phone.state().dev).toEqual({ prof: "guest", stars: [] });
  },
);

test.failing("ClearedStaysCleared: an old answer after a deletion", async () => {
  const phone = await run(
    SIGN_IN_A,
    "Shift t1 s1",
    SAVED,
    "Trigger t2, Serve t2, OtherPhoneDeletes",
    // The first tab hears of it and clears the save. Then the second tab gets its slow answer.
    "Shift t1 s2, Serve t1, Hear t1, Serve t1, Hear t1, Hear t2",
  );
  expect(phone.state().dev).toEqual({ prof: "guest", stars: [] });
});
