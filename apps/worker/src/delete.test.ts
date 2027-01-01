// "Hapus akun": what DELETE /api/me takes, and from whom.
import { CONSENT_VERSION } from "@laris/protocol/api";
import { afterEach, expect, setSystemTime, spyOn, test } from "bun:test";
import { serve } from "../test/app";

const NOW = Date.parse("2027-01-01T00:00:00Z");
const MINUTE = 60_000;
const SESSION = "__Host-laris_session";

const ADA = { sub: "1", email: "ada@contoh.test" };
const BUDI = { sub: "2", email: "budi@contoh.test" };

const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  setSystemTime();
  await Promise.all(closers.splice(0).map((close) => close()));
});

// Each parent agreed, has a star, and is signed in on two phones.
async function twoParents() {
  setSystemTime(NOW);
  const app = serve();
  closers.push(app.close);
  const family = async (person: typeof ADA) => {
    const phone = app.browser();
    const other = app.browser();
    await phone.signIn(person);
    await other.signIn(person);
    const accepted = await phone.send("POST", "/api/consent", {
      body: { version: CONSENT_VERSION },
    });
    const { id }: { id: string } = JSON.parse(await accepted.text());
    await phone.send("PUT", `/api/profiles/${id}/progress`, {
      body: { results: [{ stageId: "1-1", stars: 2, gold: false }] },
    });
    return { phone, other, id };
  };
  const ada = await family(ADA);
  const budi = await family(BUDI);
  const remove = (browser = ada.phone, id = ada.id) =>
    browser.send("DELETE", `/api/me?profileId=${id}`);
  // Every row of every table, with whose it is.
  const everything = () => ({
    parents: app.rows("SELECT * FROM parents ORDER BY google_sub"),
    sessions: app.rows("SELECT * FROM sessions ORDER BY token_hash"),
    profiles: app.rows("SELECT * FROM profiles ORDER BY id"),
    progress: app.rows("SELECT * FROM progress ORDER BY profile_id"),
  });
  const onlyBudi = () => {
    const before = everything();
    const [parent] = app.rows(`SELECT id FROM parents WHERE google_sub = '${BUDI.sub}'`);
    return {
      parents: before.parents.filter((row) => row.id === parent?.id),
      sessions: before.sessions.filter((row) => row.parent_id === parent?.id),
      profiles: before.profiles.filter((row) => row.parent_id === parent?.id),
      progress: before.progress.filter((row) => row.profile_id === budi.id),
    };
  };
  return { app, ada, budi, remove, everything, onlyBudi };
}

const expired = (response: Response) =>
  expect(response.headers.getSetCookie().at(-1)).toContain(`${SESSION}=; Max-Age=0; Path=/;`);

test("takes the parent, every session, the profile and the stars, and no row of another", async () => {
  const { app, ada, budi, remove, everything, onlyBudi } = await twoParents();
  const kept = onlyBudi();
  expect([kept.parents, kept.sessions, kept.profiles, kept.progress].map((t) => t.length)).toEqual([
    1, 2, 1, 1,
  ]);

  const response = await remove();
  expect(response.status).toBe(204);
  expired(response);
  expect(everything()).toEqual(kept);
  expect(ada.phone.jar.has(SESSION)).toBe(false);

  // Her other phone, and a second try.
  expect((await ada.other.me()).status).toBe(401);
  expect((await remove(ada.other)).status).toBe(401);
  expect((await remove()).status).toBe(401);
  const gone = await ada.other.send("POST", "/api/profiles/gone", { body: { profileId: ada.id } });
  expect(await gone.json()).toEqual({ gone: true });
  expect((await budi.other.me()).status).toBe(200);

  // Signing in again makes a new account, which is asked for consent again.
  await ada.phone.signIn(ADA);
  expect(await (await ada.phone.me()).json()).toEqual({
    email: ADA.email,
    consentNeeded: true,
    profile: null,
  });
  expect(app.count("progress")).toBe(1);
});

test("takes a sign-in of 9:59 ago, and not one of 10:01", async () => {
  const { remove, everything } = await twoParents();
  const before = everything();

  setSystemTime(NOW + 10 * MINUTE + 1000);
  const old = await remove();
  expect(old.status).toBe(403);
  expect(await old.text()).toBe('{"_tag":"SignInTooOldError"}');
  expect(everything()).toEqual(before);

  setSystemTime(NOW + 10 * MINUTE - 1000);
  expect((await remove()).status).toBe(204);
});

test("without a session, or with one that has ended, nothing is deleted", async () => {
  const { app, ada, remove, everything } = await twoParents();
  app.db.sqlite.run(`UPDATE sessions SET expires_at = ${NOW}`);
  const before = everything();
  expect((await remove()).status).toBe(401);
  ada.phone.jar.clear();
  expect((await remove()).status).toBe(401);
  expect(everything()).toEqual(before);
});

// Runs `act` on the DELETE of the parent, before D1 has it.
const onDelete = (
  app: Awaited<ReturnType<typeof twoParents>>["app"],
  act: (write: () => void) => void,
) => {
  const query = app.db.sqlite.query.bind(app.db.sqlite);
  let done = false;
  const spy = spyOn(app.db.sqlite, "query").mockImplementation(((sql: string) => {
    const statement = query(sql);
    if (done || !sql.startsWith("DELETE FROM parents")) {
      return statement;
    }
    done = true;
    return {
      all: (...params: Array<string>) => {
        let rows: Array<unknown> = [];
        act(() => (rows = statement.all(...params)));
        return rows;
      },
    };
  }) as typeof app.db.sqlite.query);
  return () => spy.mockRestore();
};

test("a deletion whose answer D1 lost is still 204", async () => {
  const { app, remove, everything, onlyBudi } = await twoParents();
  const kept = onlyBudi();
  const restore = onDelete(app, (write) => {
    write();
    throw new Error("lost");
  });
  expect((await remove()).status).toBe(204);
  restore();
  expect(everything()).toEqual(kept);
});

test("a session that went or ended meanwhile is 401, never 204, as the parent is there", async () => {
  for (const meanwhile of ["DELETE FROM sessions", `UPDATE sessions SET expires_at = ${NOW}`]) {
    const { app, remove } = await twoParents();
    const restore = onDelete(app, (write) => {
      app.db.sqlite.run(meanwhile);
      write();
    });
    expect((await remove()).status).toBe(401);
    restore();
    expect(app.count("parents")).toBe(2);
  }
});

test("tries a failed deletion twice more, then answers 503", async () => {
  const { app, remove, everything } = await twoParents();
  const before = everything();
  let tries = 0;
  const query = app.db.sqlite.query.bind(app.db.sqlite);
  const spy = spyOn(app.db.sqlite, "query").mockImplementation((sql: string) => {
    if (sql.startsWith("DELETE FROM parents") && ++tries <= 3) {
      throw new Error("D1 is down");
    }
    return query(sql);
  });

  const response = await remove();
  expect(response.status).toBe(503);
  expect(await response.text()).toBe('{"_tag":"ServiceUnavailableError"}');
  expect(tries).toBe(3);
  expect(everything()).toEqual(before);
  tries = 1;
  expect((await remove()).status).toBe(204);
  expect(tries).toBe(4);
  spy.mockRestore();
});

test("drops the cookie also when the same request moved the session's end", async () => {
  const { app, ada, remove } = await twoParents();
  app.db.sqlite.run(`UPDATE sessions SET expires_at = ${NOW + MINUTE}`);
  const response = await remove();
  expect(response.status).toBe(204);
  // One cookie for the name: the move's is replaced.
  expect(response.headers.getSetCookie()).toHaveLength(1);
  expired(response);
  expect(ada.phone.jar.has(SESSION)).toBe(false);
});

test("takes only the account that it names: another parent's profile is 403", async () => {
  const { app, ada, budi, remove, everything } = await twoParents();
  const before = everything();
  // As after another tab signed this browser in as Budi, while the card still asks about Ada.
  const response = await remove(budi.phone, ada.id);
  expect(response.status).toBe(403);
  expect(await response.text()).toBe(`{"_tag":"NotYourProfileError","profileId":"${ada.id}"}`);
  // A profile that no account has, and a request that names none.
  expect((await remove(budi.phone, crypto.randomUUID())).status).toBe(403);
  expect((await budi.phone.send("DELETE", "/api/me")).status).toBe(400);
  expect(everything()).toEqual(before);
  expect(app.count("parents")).toBe(2);
});

test("a parent who went meanwhile is no 204 for another parent's profile", async () => {
  const { app, ada, budi, remove } = await twoParents();
  const restore = onDelete(app, (write) => {
    app.db.sqlite.run(`DELETE FROM parents WHERE google_sub = '${BUDI.sub}'`);
    write();
  });
  expect((await remove(budi.phone, ada.id)).status).toBe(403);
  restore();
  expect(app.count("parents")).toBe(1);
});
