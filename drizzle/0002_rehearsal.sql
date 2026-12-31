CREATE TABLE rehearsal (id INTEGER PRIMARY KEY CHECK(id=1), stage TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE rehearsal_sessions (digest TEXT PRIMARY KEY, member INTEGER NOT NULL, demo INTEGER NOT NULL, expires INTEGER NOT NULL);
