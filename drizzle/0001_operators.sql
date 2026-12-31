CREATE TABLE operator_password (id INTEGER PRIMARY KEY CHECK(id=1), salt TEXT NOT NULL, verifier TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE operator_sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);
