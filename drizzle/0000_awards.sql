CREATE TABLE event (
  id INTEGER PRIMARY KEY CHECK(id=1),
  data TEXT NOT NULL,
  stage TEXT NOT NULL,
  assets TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE logins (proof TEXT PRIMARY KEY, member INTEGER UNIQUE NOT NULL);
--> statement-breakpoint
CREATE TABLE sessions (digest TEXT PRIMARY KEY, member INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE attempts (source TEXT PRIMARY KEY, count INTEGER NOT NULL, until_ms INTEGER NOT NULL);
