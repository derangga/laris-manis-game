# Laris Manis: database design

Draft 6, 24 December 2026. This document covers everything the game stores and why. The flows that use it are in [the system design](system-design.md).

## 1. Where data lives

| Store | Holds | Lives for |
|---|---|---|
| Browser `localStorage` | Solo progress, settings, the chosen child (Bimo or Tala), chosen profile | Until the browser or player deletes it |
| Room storage (SQLite in the Durable Object) | One co-op session | Until the room closes and its results are saved |
| D1 | Parents, sessions, profiles, progress | Until the parent deletes the account |

Step 1 of the build uses only `localStorage`. D1 and Room storage arrive in step 2.

### What we do not store

- a child's real name, age, birth date, school, photo or voice
- a record of each shift, answer or mistake
- messages between players
- IP addresses in the database

If we add something to this list later, we also need to update the consent text.

## 2. D1 tables

```
parents 1 -> many sessions
parents 1 -> many profiles 1 -> many progress
```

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
	nickname TEXT NOT NULL,
	avatar_id TEXT NOT NULL,
	player TEXT CHECK (player IN ('bimo', 'tala')),
	created_at INTEGER NOT NULL,
	UNIQUE (parent_id, nickname)
);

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
| `email` | Used only to contact the parent about the account |
| `consent_version` | Shows which consent text the parent accepted. A new text asks them again. |
| `signed_in_at` | Deleting data needs a sign-in from the last 10 minutes |
| `nickname` | Two words from our lists in `packages/protocol`, such as "Kucing Ceria". The Worker checks both words. Two families can have the same nickname. |
| `avatar_id` | One of `oyen`, `donat`, `apel`, `bola`, `payung`, `kelapa`, `pisang`, `bajaj`. The Worker checks it. No image is stored. |
| `player` | The child chosen for this profile, Bimo or Tala. It is empty until they choose. Siblings may choose the same one. |
| No row in `progress` | The player has not passed that stage. We do not save fails. |
| No check on `stage_id` in SQL | The Worker checks it, so a new world needs no database change |

Open stages are not stored. `openStages()` calculates them from `progress`.

## 3. Main queries

I ran this schema and these queries in SQLite, the engine behind D1. They also need a test in local D1 when we build them.

### Find the session on each request

```sql
SELECT parent_id, signed_in_at FROM sessions
WHERE token_hash = ?1 AND expires_at > ?2;
```

### Load all children and their progress

```sql
SELECT p.id, p.nickname, p.avatar_id, p.player, g.stage_id, g.stars, g.gold
FROM profiles p
LEFT JOIN progress g ON g.profile_id = p.id
WHERE p.parent_id = ?1
ORDER BY p.created_at;
```

### Create a profile

One statement checks consent and the limit of 5. Two requests at the same time cannot pass the limit.

```sql
INSERT INTO profiles (id, parent_id, nickname, avatar_id, created_at)
SELECT ?1, p.id, ?3, ?4, ?5 FROM parents p
WHERE p.id = ?2
	AND p.consent_version = ?6
	AND (SELECT count(*) FROM profiles WHERE parent_id = p.id) < 5;
```

If no row is added, the Worker reads the parent to find out which rule stopped it.

### Save the choice of Bimo or Tala

```sql
UPDATE profiles SET player = ?3 WHERE id = ?1 AND parent_id = ?2;
```

The newest choice wins. If no row changes, the profile belongs to another parent or is deleted.

### Save a result, keeping the best

Solo sync and co-op both use this query.

```sql
INSERT INTO progress (profile_id, stage_id, stars, gold, updated_at)
SELECT id, ?2, ?3, ?4, ?5 FROM profiles WHERE id = ?1
ON CONFLICT (profile_id, stage_id) DO UPDATE SET
	stars = max(stars, excluded.stars),
	gold = max(gold, excluded.gold),
	updated_at = excluded.updated_at
WHERE excluded.stars > stars OR excluded.gold > gold;
```

- Sending a result twice changes nothing, so retries are safe.
- A lower result never replaces a better one.
- If the parent deleted the profile during the shift, nothing is saved and nothing fails.

A co-op result runs this query once for each player.

### Delete an account

```sql
DELETE FROM parents WHERE id = ?1;
```

Sessions, profiles and progress go with it. The flow, also for other phones and running co-op shifts, is in [the system design](system-design.md), section 5.

### Delete one child

```sql
DELETE FROM profiles WHERE id = ?1 AND parent_id = ?2;
```

The progress of that child goes with it.

### Backups

We make no backups. D1 keeps its own history of the last 7 days on the free plan, or 30 days on the paid plan ([Cloudflare](https://developers.cloudflare.com/d1/reference/time-travel/)). It is always on, so deleted data can stay in that history until then. We do not plan to restore from it, because a restore would bring deleted accounts back.

### Daily cleanup

```sql
DELETE FROM sessions WHERE expires_at <= ?1;
DELETE FROM parents WHERE consented_at IS NULL AND created_at < ?1;
```

The second query removes parents who signed in but never accepted the consent text. It uses a limit of 30 days. It reads the whole `parents` table, which is fine once a day.

## 4. Room storage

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
	"profileId": null,
	"seen": ["market"]
}
```

- Two open copies of the game share this save. Each save writes only its own changes on top of what is stored, so a choice made in the other copy stays.
- `player` is `"bimo"`, `"tala"` or `null`. It is `null` until the child chooses.
- The opening plays when `player` is `null`, so we do not store separately that it was seen. If a child closes the game before choosing, the opening plays again.
- Changing `player` never changes `progress`.
- `seen` lists the story scenes that the child finished or skipped. It is missing until the first one, and a save without it is good, so `version` stays 1. The game keeps names that it does not know, and two open copies of the game add up their lists. It stays on the device.
- `sound` and `music` are on or off, like the switches on the settings screen. The volumes are fixed in the code. `language` is added together with English.
- `failsInARow` goes up after a failed shift and back to 0 when the stage is passed. A shift that the child stops changes nothing.
- If saving fails, the game keeps the progress in memory and shows the message once in each visit.
- For a signed-in child, `player` is a copy of the value in their profile. On a new phone the game reads it from the account, so the opening does not play again.
- Save after each shift, each settings change and each choice of Bimo or Tala or finished scene, not during a shift.
- Upgrade an old `version` step by step when the game starts.
- If the save cannot be read, copy it to `larismanis.save.broken` and start fresh. The opening then plays again.
- Ask the browser to keep the data with `navigator.storage.persist()`. The browser may refuse.
- For a signed-in child, this save also works offline. The client sends it to the Worker when the connection returns.

If several children share a device without signing in, they share one save, and also one choice of Bimo or Tala. Profiles solve this in step 2.

## 6. Migrations

- D1 migrations are numbered SQL files in `apps/worker/migrations`. The first is `0001_init.sql`.
- Never edit a migration that has run in production. Add a new one.
- Add columns and tables first, and remove old ones in a later release. The old Worker may still run for a short time.
- Local dev applies migrations each time it starts.

## 7. Left out for now

| Idea | Why it waits |
|---|---|
| Friend list | Codes and links cover the first release, and a list adds child safety questions |
| Hats and decorations | They come after World 1. They will need one table. |
| Learning report for parents | Useful, but it means storing more about each child. It needs its own consent decision. |
