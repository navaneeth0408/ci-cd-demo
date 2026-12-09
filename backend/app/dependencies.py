import sqlite3

from fastapi import Header, HTTPException, status

from app.database import get_db_connection


def get_current_user(x_user: str = Header(...)) -> dict:
    try:
        with get_db_connection() as connection:
            user = connection.execute(
                "SELECT id, username FROM users WHERE username = ?",
                (x_user,),
            ).fetchone()
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while identifying user.",
        ) from exc

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unknown demo user.",
        )

    return {
        "id": user["id"],
        "username": user["username"],
    }