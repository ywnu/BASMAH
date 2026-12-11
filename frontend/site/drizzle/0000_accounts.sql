CREATE TABLE auth_accounts (id TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, verifier TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE auth_sessions (digest TEXT PRIMARY KEY NOT NULL, account_id TEXT NOT NULL REFERENCES auth_accounts(id), expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE auth_attempts (bucket TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL, expires INTEGER NOT NULL);
