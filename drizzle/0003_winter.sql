CREATE TABLE lt_people (proof TEXT PRIMARY KEY, member INTEGER UNIQUE NOT NULL CHECK(member BETWEEN 0 AND 28), name TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE lt_sessions (digest TEXT PRIMARY KEY, member INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE lt_letters (member INTEGER PRIMARY KEY CHECK(member BETWEEN 0 AND 28), body TEXT NOT NULL, revision INTEGER NOT NULL);
