import { expect, test } from "bun:test";
import { createWakeLock } from "./wake-lock";

// A browser whose requests are answered by hand.
function fake() {
  const answers: Array<{ grant: () => void; refuse: () => void }> = [];
  let requests = 0;
  let live = 0;
  const api = {
    request: () => {
      requests++;
      return new Promise<WakeLockSentinel>((resolve, reject) => {
        let released = false;
        answers.push({
          grant: () => {
            live++;
            resolve({
              release: async () => {
                if (!released) {
                  live--;
                }
                released = true;
              },
            } as WakeLockSentinel);
          },
          refuse: () => reject(new DOMException("low battery", "NotAllowedError")),
        });
      });
    },
  };
  // Lets every `then` of the module run.
  const settle = () =>
    new Promise((done) => {
      setImmediate(done);
    });
  return { api, answers, settle, requests: () => requests, live: () => live };
}

test("one lock for each running part of a shift", async () => {
  const browser = fake();
  const wake = createWakeLock(browser.api);
  const step = async (call: () => void, requests: number, live: number) => {
    call();
    browser.answers.shift()?.grant();
    await browser.settle();
    expect([browser.requests(), browser.live()]).toEqual([requests, live]);
  };
  await step(wake.hold, 1, 1); // start
  await step(wake.release, 1, 0); // pause
  await step(wake.hold, 2, 1); // continue
  await step(wake.release, 2, 0); // page hidden
  await step(wake.hold, 3, 1); // back, and continued
  await step(wake.release, 3, 0); // result
  await step(wake.release, 3, 0); // left
});

test("a late answer leaves no lock behind", async () => {
  const browser = fake();
  const wake = createWakeLock(browser.api);
  wake.hold();
  wake.release();
  browser.answers.shift()!.grant();
  await browser.settle();
  expect(browser.live()).toBe(0);
});

test("in any order, a lock is held only after a hold", async () => {
  // A fixed pseudo random order, so a failure comes back.
  let seed = 1;
  const random = (below: number) => (seed = (seed * 48_271) % 2_147_483_647) % below;
  for (let run = 0; run < 300; run++) {
    const browser = fake();
    const wake = createWakeLock(browser.api);
    let running = false;
    const answer = () => {
      const [next] = browser.answers.splice(random(browser.answers.length), 1);
      if (random(4) === 0) {
        next?.refuse();
      } else {
        next?.grant();
      }
    };
    for (let step = 0; step < 20; step++) {
      const move = random(3);
      if (move === 2) {
        answer();
      } else {
        running = move === 0;
        if (running) {
          wake.hold();
        } else {
          wake.release();
        }
      }
      await browser.settle();
      expect(browser.live()).toBeLessThanOrEqual(running ? 1 : 0);
    }
    while (browser.answers.length) {
      answer();
    }
    await browser.settle();
    expect(browser.live()).toBeLessThanOrEqual(running ? 1 : 0);
  }
});

test("without the API nothing happens", () => {
  const wake = createWakeLock(undefined);
  wake.hold();
  wake.release();
});
