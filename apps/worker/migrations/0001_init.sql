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
