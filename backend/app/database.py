import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

BACKEND_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BACKEND_DIR / "branchflow.db"


def get_db_path() -> Path:
    configured_path = os.getenv("BRANCHFLOW_DB_PATH")
    return Path(configured_path) if configured_path else DEFAULT_DB_PATH


@contextmanager
def get_db_connection() -> Iterator[sqlite3.Connection]:
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_db() -> None:
    with get_db_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
                owner_id INTEGER REFERENCES users(id)
            )
            """
        )

        existing_columns = {
            row["name"]
            for row in connection.execute("PRAGMA table_info(records)").fetchall()
        }
        if "owner_id" not in existing_columns:
            connection.execute(
                "ALTER TABLE records ADD COLUMN owner_id INTEGER REFERENCES users(id)"
            )

        # Seed local security-lab demo users (not production authentication)
        connection.executemany(
            "INSERT OR IGNORE INTO users (username) VALUES (?)",
            [("alice",), ("bob",)],
        )

        alice_row = connection.execute(
            "SELECT id FROM users WHERE username = ?",
            ("alice",),
        ).fetchone()
        if alice_row is not None:
            connection.execute(
                "UPDATE records SET owner_id = ? WHERE owner_id IS NULL",
                (alice_row["id"],),
            )
