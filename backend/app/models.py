import sqlite3
from typing import Any

from app.database import get_db_connection
from app.schemas import RecordCreate, RecordUpdate


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "category": row["category"],
        "status": row["status"],
        "created_at": row["created_at"],
    }


def list_records(owner_id: int) -> list[dict[str, Any]]:
    with get_db_connection() as connection:
        rows = connection.execute(
            """
            SELECT id, title, description, category, status, created_at
            FROM records
            WHERE owner_id = ?
            ORDER BY id DESC
            """,
            (owner_id,),
        ).fetchall()
    return [_row_to_dict(row) for row in rows]


def get_record_by_id(record_id: int, owner_id: int) -> dict[str, Any] | None:
    with get_db_connection() as connection:
        row = connection.execute(
            """
            SELECT id, title, description, category, status, created_at
            FROM records
            WHERE id = ? AND owner_id = ?
            """,
            (record_id, owner_id),
        ).fetchone()

    return _row_to_dict(row) if row is not None else None


def create_record(payload: RecordCreate, owner_id: int) -> dict[str, Any]:
    with get_db_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO records (title, description, category, status, owner_id)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                payload.title,
                payload.description,
                payload.category,
                payload.status,
                owner_id,
            ),
        )
        new_id = cursor.lastrowid
        row = connection.execute(
            """
            SELECT id, title, description, category, status, created_at
            FROM records
            WHERE id = ? AND owner_id = ?
            """,
            (new_id, owner_id),
        ).fetchone()
    if row is None:
        raise RuntimeError("Failed to retrieve newly created record")
    return _row_to_dict(row)


def update_record(
    record_id: int, payload: RecordUpdate, owner_id: int
) -> dict[str, Any] | None:
    with get_db_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE records
            SET title = ?, description = ?, category = ?, status = ?
            WHERE id = ? AND owner_id = ?
            """,
            (
                payload.title,
                payload.description,
                payload.category,
                payload.status,
                record_id,
                owner_id,
            ),
        )
        if cursor.rowcount == 0:
            return None
        row = connection.execute(
            """
            SELECT id, title, description, category, status, created_at
            FROM records
            WHERE id = ? AND owner_id = ?
            """,
            (record_id, owner_id),
        ).fetchone()
    return _row_to_dict(row) if row is not None else None


def delete_record(record_id: int, owner_id: int) -> bool:
    with get_db_connection() as connection:
        cursor = connection.execute(
            """
            DELETE FROM records
            WHERE id = ? AND owner_id = ?
            """,
            (record_id, owner_id),
        )
        return cursor.rowcount > 0


def search_records(query: str, owner_id: int) -> list[dict[str, Any]]:
    sql = """
        SELECT id, title, description, category, status, created_at
        FROM records
        WHERE owner_id = ? AND title LIKE ?
        ORDER BY id DESC
    """

    with get_db_connection() as connection:
        rows = connection.execute(sql, (owner_id, f"%{query}%")).fetchall()

    return [_row_to_dict(row) for row in rows]