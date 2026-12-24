"""SQLite storage for local accounts and actual UI interactions."""

import hashlib
import hmac
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4


def now():
    return datetime.now(timezone.utc).isoformat()


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 600_000).hex()


def public_user(row):
    return {"id": row["id"], "name": row["name"], "email": row["email"],
            "profileId": row["profile_id"], "createdAt": row["created_at"]}


class Storage:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.path = path
        with self.connect() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS accounts (
                    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
                    salt TEXT NOT NULL, password_hash TEXT NOT NULL,
                    profile_id TEXT NOT NULL UNIQUE, kion_user_id TEXT, created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES accounts(id),
                    expires_at REAL NOT NULL
                );
                CREATE TABLE IF NOT EXISTS events (
                    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES accounts(id),
                    movie_id TEXT NOT NULL, type TEXT NOT NULL, timestamp TEXT NOT NULL,
                    watched_pct REAL
                );
                CREATE INDEX IF NOT EXISTS events_by_user ON events(user_id, timestamp);
                CREATE TABLE IF NOT EXISTS viewing_details (
                    event_id TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
                    source TEXT NOT NULL, timestamp_precision TEXT NOT NULL,
                    completion TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS favorites (
                    user_id TEXT NOT NULL REFERENCES accounts(id), movie_id TEXT NOT NULL,
                    PRIMARY KEY (user_id, movie_id)
                );
                CREATE TABLE IF NOT EXISTS feedback (
                    user_id TEXT NOT NULL REFERENCES accounts(id), movie_id TEXT NOT NULL,
                    value TEXT NOT NULL, PRIMARY KEY (user_id, movie_id)
                );
                CREATE TABLE IF NOT EXISTS preferences (
                    user_id TEXT NOT NULL REFERENCES accounts(id), genre TEXT NOT NULL,
                    PRIMARY KEY (user_id, genre)
                );
            """)

    @contextmanager
    def connect(self):
        db = sqlite3.connect(self.path, timeout=30)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys = ON")
        try:
            with db:
                yield db
        finally:
            db.close()

    def register(self, name, email, password, kion_user_id=None):
        user_id = str(uuid4())
        salt = secrets.token_hex(16)
        with self.connect() as db:
            db.execute("INSERT INTO accounts VALUES (?, ?, ?, ?, ?, ?, ?, ?)", (
                user_id, name, email, salt, password_hash(password, salt),
                f"local:{user_id}", kion_user_id, now(),
            ))
            return dict(db.execute("SELECT * FROM accounts WHERE id = ?", (user_id,)).fetchone())

    def login(self, email, password):
        with self.connect() as db:
            row = db.execute("SELECT * FROM accounts WHERE email = ?", (email,)).fetchone()
        # Do the same password derivation for unknown accounts.
        hashed = password_hash(password, row["salt"] if row else "unknown-account")
        return dict(row) if row and hmac.compare_digest(hashed, row["password_hash"]) else None

    def session(self, account):
        token = secrets.token_urlsafe(32)
        with self.connect() as db:
            db.execute("INSERT INTO sessions VALUES (?, ?, ?)", (
                hashlib.sha256(token.encode()).hexdigest(), account["id"], time.time() + 7 * 86400,
            ))
        return {"token": token, "user": public_user(account)}

    def authenticate(self, token):
        with self.connect() as db:
            row = db.execute("""SELECT a.* FROM accounts a JOIN sessions s ON s.user_id = a.id
                WHERE s.token_hash = ? AND s.expires_at > ?""",
                (hashlib.sha256(token.encode()).hexdigest(), time.time())).fetchone()
            return dict(row) if row else None

    def events(self, user_id):
        with self.connect() as db:
            return [dict(row) for row in db.execute("""
                SELECT e.*, COALESCE(d.source, 'manual') AS source,
                       COALESCE(d.timestamp_precision, 'instant') AS timestamp_precision, d.completion
                FROM events e LEFT JOIN viewing_details d ON d.event_id = e.id
                WHERE e.user_id = ? ORDER BY e.timestamp, e.rowid
            """, (user_id,))]

    def add_event(self, db, user_id, movie_id, event_type, watched_pct=None, timestamp=None):
        event_id = str(uuid4())
        db.execute("INSERT INTO events VALUES (?, ?, ?, ?, ?, ?)", (
            event_id, user_id, movie_id, event_type, timestamp or now(), watched_pct,
        ))
        return event_id
