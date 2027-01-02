# Laris Manis: database design

Draft 7, 1 January 2027. This document covers everything the game stores and why. The flows that use it are in [the system design](system-design.md).

## 1. Where data lives

| Store | Holds | Lives for |
|---|---|---|
| Browser `localStorage` | Solo progress, settings, the chosen child (Bimo or Tala), the ID of the account's profile, and in its own key a mark that a sign-in was started | Until the browser or player deletes it |
| Browser `sessionStorage` | The profile to delete, and when the parent asked, in the key `larismanis.delete` | Until the game starts again in that tab, as it does after Google, or the tab closes |
| Browser `sessionStorage` | Where a parent left the game for `/tentang`, `/ketentuan` or `/privasi`: the world of the map, and which cards were open, in the key `larismanis.back` | Until the game starts again in that tab, or the tab closes |
| Room storage (SQLite in the Durable Object) | One co-op session | Until the room closes and its results are saved. Waits for co-op. |
| D1 | Parents, sessions, profiles, progress | Until the parent deletes the account |

Step 1 of the build uses only `localStorage`. D1 arrives in step 2, with sign-in and the cloud save. Room storage arrives in step 3, with co-op.

### What we do not store

- a child's real name, age, birth date, school, photo or voice
- a record of each shift, answer or mistake
- messages between players
- IP addresses in the database

If we add something to this list later, we also need to update the consent text.

## 2. D1 tables

```
parents 1 -> many sessions
parents 1 -> 1 profiles 1 -> many progress
```

One account has one save, so a parent has at most one profile. Co-op allows more.

All times are whole numbers in milliseconds since 1970, in UTC.

```sql
CREATE TABLE parents (
	id TEXT PRIMARY KEY,
	google_sub TEXT NOT NULL UNIQUE,
	email TEXT NOT NULL,
	consent_version INTEGER,
	consented_at INTEGER,
	created_at INTEGER NOT NULL,
	CHECK ((consent_version IS NULL) = (consented_at IS NULL))
);

CREATE TABLE sessions (
	token_hash TEXT PRIMARY KEY,
	parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
	signed_in_at INTEGER NOT NULL,
	expires_at INTEGER NOT NULL
);

CREATE INDEX sessions_by_parent ON sessions(parent_id);
CREATE INDEX sessions_by_expiry ON sessions(expires_at);

CREATE TABLE profiles (
	id TEXT PRIMARY KEY,
	parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
	player TEXT CHECK (player IN ('bimo', 'tala')),
	created_at INTEGER NOT NULL
);

-- Co-op drops this index.
CREATE UNIQUE INDEX profiles_by_parent ON profiles(parent_id);

CREATE TABLE progress (
	profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
	stage_id TEXT NOT NULL,
	stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 3),
	gold INTEGER NOT NULL DEFAULT 0 CHECK (gold IN (0, 1)),
	updated_at INTEGER NOT NULL,
	PRIMARY KEY (profile_id, stage_id),
	CHECK (gold = 0 OR stars = 3)
) WITHOUT ROWID;
```

### Notes on the tables

| Column or rule | Why |
|---|---|
| `google_sub` | Google's fixed ID for a person. An email address can change, so we never use it to find a parent. |
| `email` | Used only to contact the parent about the account. Each sign-in updates it. |
| `consent_version` | Shows which consent text the parent accepted. A new text asks them again. |
| `signed_in_at` | Deleting the account needs a sign-in from the last 10 minutes |
| `expires_at` | 90 days after the last use, moved at most once a day |
| `profiles` with one row for each parent | Co-op and `profileId` in the browser save need its ID. Co-op adds `nickname` and `avatar_id`. |
| `player` | The child chosen in this account, Bimo or Tala. It is empty until a device sends a choice. |
| No row in `progress` | The player has not passed that stage. We do not save fails. |
| No check on `stage_id` in SQL | The Worker checks it, so a new world needs no database change |

Open stages are not stored. `openStages()` calculates them from `progress`.

## 3. Main queries

I ran this schema and every statement in this document in SQLite, the engine behind D1, with foreign keys on. They also need a test in local D1 when we build them.

Each query lists its parameters below it. "Now" is the time of the request.

### Find the session on each request

```sql
SELECT s.parent_id, s.signed_in_at, a.google_sub, a.consent_version
FROM sessions s JOIN parents a ON a.id = s.parent_id
WHERE s.token_hash = ?1 AND s.expires_at > ?2;
```

`?1` hash of the cookie's token, `?2` now.

### Keep a session alive

```sql
UPDATE sessions SET expires_at = ?2 + 7776000000
WHERE token_hash = ?1 AND expires_at > ?2 AND expires_at <= ?2 + 7689600000;
```

`?1` hash of the token, `?2` now. The Worker adds `RETURNING token_hash`, to know whether a row changed. The end moves to 90 days from now, only when it is 89 days away or less. So a session is written at most once a day. When a row changes, the Worker sends the cookie again.

### Find or create the parent

```sql
INSERT INTO parents (id, google_sub, email, created_at) VALUES (?1, ?2, ?3, ?4)
ON CONFLICT (google_sub) DO UPDATE SET email = excluded.email
RETURNING id;
```

`?1` a new parent ID, `?2` Google's ID, `?3` email, `?4` now. A parent who is already there keeps their ID. We never look a parent up by email.

When the browser has a session, the Worker first compares `google_sub` of that session with Google's ID. With another ID it changes nothing.

### Create a session

```sql
INSERT INTO sessions (token_hash, parent_id, signed_in_at, expires_at)
VALUES (?1, ?2, ?3, ?3 + 7776000000);
```

`?1` hash of a new token, `?2` parent, `?3` now.

### Delete a session

```sql
DELETE FROM sessions WHERE token_hash = ?1;
```

`?1` hash of the token. Signing out uses it. So does signing in again, for the session that the browser had before.

### Load the account

```sql
SELECT a.email, a.consent_version, p.id AS profile_id, p.player, g.stage_id, g.stars, g.gold
FROM parents a
LEFT JOIN profiles p ON p.parent_id = a.id
LEFT JOIN progress g ON g.profile_id = p.id
WHERE a.id = ?1
ORDER BY g.stage_id;
```

`?1` parent of the session. `GET /api/me` uses it. `profile_id` is empty until the parent agrees.

### Agree, and create the profile

The Worker accepts only the current version. It runs these two statements in one D1 batch.

```sql
UPDATE parents SET consent_version = ?2, consented_at = ?3
WHERE id = ?1 AND consent_version IS NOT ?2;

INSERT INTO profiles (id, parent_id, created_at)
SELECT ?2, id, ?3 FROM parents
WHERE id = ?1 AND consented_at IS NOT NULL
	AND NOT EXISTS (SELECT 1 FROM profiles WHERE parent_id = ?1);
```

First statement: `?1` parent, `?2` consent version, `?3` now. Second statement: `?1` parent, `?2` a new profile ID, `?3` now. Accepting the same version twice keeps the first time.

### Say no to the consent text

```sql
DELETE FROM parents WHERE id = ?1 AND consented_at IS NULL;
```

`?1` parent of the session. It deletes only a parent who never agreed, and their sessions go with them. A parent who agreed to an older version keeps the account and its stars. The Worker then deletes the session. Either way, the parent is signed out.

### Save the choice of Bimo or Tala

```sql
UPDATE profiles SET player = ?3
WHERE id = ?1 AND parent_id = (SELECT id FROM parents WHERE id = ?2 AND consent_version = ?4);
```

`?1` profile, `?2` parent, `?3` choice, `?4` current consent version. The last choice that reaches the Worker wins. We store no time of the choice.

### Save a result, keeping the best

```sql
INSERT INTO progress (profile_id, stage_id, stars, gold, updated_at)
SELECT p.id, ?3, ?4, ?5, ?6 FROM profiles p
JOIN parents a ON a.id = p.parent_id
WHERE p.id = ?1 AND p.parent_id = ?2 AND a.consent_version = ?7
ON CONFLICT (profile_id, stage_id) DO UPDATE SET
	stars = max(stars, excluded.stars),
	gold = max(gold, excluded.gold),
	updated_at = excluded.updated_at
WHERE excluded.stars > stars OR excluded.gold > gold;
```

`?1` profile, `?2` parent, `?3` stage, `?4` stars, `?5` gold, `?6` now, `?7` current consent version.

- The query itself checks that the profile belongs to this parent, and that the parent accepted the current version.
- Sending a result twice changes nothing, so retries are safe.
- A lower result never replaces a better one.
- If the profile was deleted meanwhile, nothing is saved and nothing fails.

The Worker reads the consent version with the session, to answer early with a clear error. The check inside each query holds even if the version changes between the two.

Co-op saves results too, once for each player. Its Room then has to keep each player's parent ID with the result.

### Answer with the combined result

```sql
SELECT a.consent_version, p.player, g.stage_id, g.stars, g.gold FROM profiles p
JOIN parents a ON a.id = p.parent_id
LEFT JOIN progress g ON g.profile_id = p.id
WHERE p.id = ?1 AND p.parent_id = ?2
ORDER BY g.stage_id;
```

`?1` profile, `?2` parent. It is the last statement of one D1 batch with the choice and the results above, so no deletion comes between. No row means that the profile is gone or belongs to another parent, and that nothing was saved. The Worker then answers `NotYourProfile`. A consent version other than the current one means that it changed after the session was read. The Worker then answers `NoConsent`. After a try that D1 reported as failed, "nothing was saved" is not sure, so the Worker answers 503 in place of either.

### Was this profile deleted

```sql
SELECT NOT EXISTS (SELECT 1 FROM profiles WHERE id = ?1) AS gone;
```

`?1` profile. It needs no session.

### Delete an account

```sql
DELETE FROM parents WHERE id = (
	SELECT s.parent_id FROM sessions s JOIN profiles p ON p.parent_id = s.parent_id
	WHERE s.token_hash = ?1 AND s.expires_at > ?2
		AND s.signed_in_at > ?2 - 600000 AND p.id = ?3
) RETURNING id;
```

`?1` hash of the token, `?2` now, `?3` the profile that the request names. One statement checks the session, its age and whose profile it is, and deletes. Sessions, the profile and progress go with the parent.

Without a row, a second query says why:

```sql
SELECT EXISTS (SELECT 1 FROM parents WHERE id = ?1) AS parent,
	EXISTS (SELECT 1 FROM sessions WHERE token_hash = ?2 AND expires_at > ?3) AS session,
	EXISTS (SELECT 1 FROM profiles WHERE id = ?4) AS profile,
	EXISTS (SELECT 1 FROM profiles WHERE id = ?4 AND parent_id = ?1) AS own;
```

`?1` the parent of the session as the request found it, `?2` hash of the token, `?3` now, `?4` the named profile. Parent and profile gone: an earlier try deleted them, 204. Parent there and session gone: `SignedOut`. Profile not this parent's: `NotYourProfile`. Else the sign-in is older than 10 minutes: `SignInTooOld`. The flow, also for other phones, is in [the system design](system-design.md), section 5.

Deleting one child waits for co-op.

### Backups

We make no backups. D1 keeps its own history of the last 7 days on the free plan, or 30 days on the paid plan ([Cloudflare](https://developers.cloudflare.com/d1/reference/time-travel/)). It is always on, so deleted data can stay in that history until then. We do not plan to restore from it, because a restore would bring deleted accounts back.

### Daily cleanup

```sql
DELETE FROM sessions WHERE expires_at <= ?1;
DELETE FROM parents WHERE consented_at IS NULL AND created_at < ?1 - 2592000000;
```

`?1` now. The second query removes parents who signed in but never accepted the consent text, after 30 days. It reads the whole `parents` table, which is fine once a day.

Only production runs this on a schedule. A preview's database is deleted with the preview.

## 4. Room storage

This waits for co-op.

Each Room has its own small SQLite database. Only that Room can read it.

```sql
CREATE TABLE room (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	seq INTEGER NOT NULL,
	state TEXT NOT NULL,
	updated_at INTEGER NOT NULL
);

CREATE TABLE outbox (
	shift_id TEXT NOT NULL,
	profile_id TEXT NOT NULL,
	stage_id TEXT NOT NULL,
	stars INTEGER NOT NULL,
	gold INTEGER NOT NULL,
	attempts INTEGER NOT NULL DEFAULT 0,
	next_try_at INTEGER NOT NULL,
	PRIMARY KEY (shift_id, profile_id)
);
```

`room` always has one row. `state` is JSON with these parts, checked by a schema when the Room reads it:

| Part | Holds |
|---|---|
| `status` | `waiting`, `knocking`, `ready`, `playing`, `paused`, `result` or `closed` |
| `players` | Profile ID, nickname, avatar, seat, last action number, and whether they left during this shift, for the host and the friend |
| `hostProgress` | Used to decide which stages the host can choose |
| `shift` | The full `Shift` from `packages/game`, or nothing between shifts |
| `deadlines` | Room timers: idle, away and countdown |
| `rulesVersion` | The version of the rules this shift started with |

One JSON value is simpler than many small tables here. The Room always reads and writes the whole shift, and never searches inside it.

### Rules for Room storage

- Create the tables in `open()`, not when the object starts. A wrong code then stores nothing.
- Save after every action, before sending it to the players. Save the player's last action number at the same time.
- Write the finished shift and its outbox rows in one transaction.
- Set the alarm to the earliest of the shift, room and outbox times. Write it only when it changes.
- After the room closes and the outbox is empty, delete everything.

If a new release changes the shape of `state`, a Room that cannot read its old state closes with a friendly message. Rooms are short, so we do not migrate them.

### Free plan estimate

A shift with 100 actions writes about 120 rows, including alarm changes. The free plan allows [100,000 rows a day](https://developers.cloudflare.com/durable-objects/platform/pricing), or about 830 shifts. This is an estimate, so measure it with a real shift.

## 5. Browser storage

One key, `larismanis.save`, holds the solo save:

```json
{
	"version": 1,
	"player": "tala",
	"progress": {
		"1-1": { "stars": 3, "gold": true },
		"1-2": { "stars": 1, "gold": false }
	},
	"failsInARow": { "1-3": 2 },
	"settings": { "timer": true, "sound": true, "music": true },
	"profileId": "pr_4hn7qz",
	"playerToSend": true,
	"clears": 1,
	"puts": 3,
	"seen": ["market"]
}
```

- Two open copies of the game share this save. Each save writes only its own changes on top of what is stored, so a choice made in the other copy stays. Stars and seen scenes that a copy only holds in memory go into the save when it is joined to the same profile as before, and never otherwise, so what a sign-out cleared does not come back.
- `player` is `"bimo"`, `"tala"` or `null`. It is `null` until the child chooses.
- The opening plays when `player` is `null`, so we do not store separately that it was seen. If a child closes the game before choosing, the opening plays again.
- Changing `player` never changes `progress`.
- `seen` lists the story scenes that the child finished or skipped. It is missing until the first one, and a save without it is good, so `version` stays 1. The game keeps names that it does not know, and two open copies of the game add up their lists. It stays on the device.
- `sound` and `music` are on or off, like the switches on the settings screen. The volumes are fixed in the code. `language` is added together with English.
- `profileId` is `null` for a guest. Otherwise it is the profile that this save is joined to, in [the system design](system-design.md), section 5.
- `playerToSend` arrives with sign-in. It says that a child chose on this device after the join, and the account does not have it yet. It is missing when nothing waits, so `version` stays 1. A guest needs no such mark, because a guest's choice was never sent.
- `clears` counts how often a sign-out or a deletion cleared the child's part on this device. It is missing until the first time, and a save without it is good, so `version` stays 1. A tab compares it to ignore an answer that is older than a clear, as in [the system design](system-design.md), section 5.
- `puts` counts the `PUT`s of this device, from every tab, that may have been written: one up before a `PUT` leaves, and one down when it is refused. It is missing at 0, and a save without it is good, so `version` stays 1. A join is taken back only while it is missing, as in [the system design](system-design.md), section 5.
- `failsInARow` goes up after a failed shift and back to 0 when the stage is passed. A shift that the child stops changes nothing.
- If saving fails, the game keeps the progress in memory and shows the message once in each visit.
- For a signed-in child, the account has the choice too. On a new phone the game reads it from the account, so the opening does not play again.
- Save after each shift, each settings change and each choice of Bimo or Tala or finished scene, not during a shift.
- Upgrade an old `version` step by step when the game starts.
- If the save cannot be read, copy it to `larismanis.save.broken` and start fresh. The opening then plays again.
- Ask the browser to keep the data with `navigator.storage.persist()`. The browser may refuse.
- For a signed-in child, this save also works offline. The client sends it to the Worker when the connection returns.

If several children share a device, they share one save, and also one choice of Bimo or Tala. An account has one save too. Several profiles, which come with co-op, solve this.

### What gets cleared

Signing out and deleting the account clear these parts of a joined save:

- `progress`
- `failsInARow`
- `seen`
- `player`
- `playerToSend`
- `profileId`
- `puts`

Signing out clears only when the account has every result and the choice. A save with anything more, such as a star that another copy of the game earned during the sign-out, is kept with its `profileId`.

`settings` stay, and `clears` goes up by one. The same happens on a phone that hears that its profile was deleted. **Use only the account's** clears the same parts before the save takes the account's, and leaves `clears` and `puts` as they are.

The key `larismanis.save.broken` goes together with the save, on every path that clears the save.

### The sign-in mark

A second key, `larismanis.account`, says that this device may have a session. It is apart from the save, and only its presence counts.

- It is set when the parent taps sign in, and again when `GET /api/me` answers signed in.
- It is removed after signing out, declining the consent text and deleting the account.
- It is also removed when `GET /api/me` says signed out and the save has no `profileId`.

Closing the game during the consent screen or the question leaves `profileId` null. With this key, the next start still asks the server.

## 6. Migrations

- D1 migrations are numbered SQL files in `apps/worker/migrations`. The first is `0001_init.sql`.
- Never edit a migration that has run in production. Add a new one.
- Add columns and tables first, and remove old ones in a later release. The old Worker may still run for a short time.
- Local dev applies migrations each time it starts.

## 7. Left out for now

| Idea | Why it waits |
|---|---|
| Several children in one account, with nicknames and pictures | They come with co-op. Co-op drops the index `profiles_by_parent` and adds `nickname` and `avatar_id`. |
| Friend list | Codes and links cover the first release, and a list adds child safety questions |
| Hats and decorations | They come after World 1. They will need one table. |
| Learning report for parents | Useful, but it means storing more about each child. It needs its own consent decision. |
